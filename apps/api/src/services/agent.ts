import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { agentTools } from '../tools/definitions';
import { executeToolCall } from '../tools/executor';
import { cloneOrPullRepo } from './github';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

interface FailureEvidence {
  type: string;
  selector?: string;
  error: string;
  screenshotBase64?: string;
  consoleLogs: string[];
  networkErrors: string[];
  url: string;
}

interface AgentResult {
  diagnosis: string;
  reasoning: string[];
  fix?: {
    filePath: string;
    description: string;
    diff: string;
  };
}

type StreamCallback = (event: { type: string; content: string }) => void;

export async function runDiagnosticAgent(
  evidence: FailureEvidence,
  repoUrl: string,
  onStream?: StreamCallback
): Promise<AgentResult> {
  const emit = (type: string, content: string) => {
    onStream?.({ type, content });
  };

  // Clone/pull repo
  emit('status', 'Cloning repository...');
  const repoContext = await cloneOrPullRepo(repoUrl);
  emit('status', 'Repository ready');

  // Convert tools to Gemini 3 format
  const functionDeclarations = agentTools.map(tool => ({
    name: tool.name,
    description: tool.description,
    parametersJsonSchema: tool.parametersJsonSchema
  }));

  // Build initial content with multimodal support
  const initialParts: any[] = [];
  
  if (evidence.screenshotBase64) {
    initialParts.push({
      inlineData: {
        mimeType: 'image/png',
        data: evidence.screenshotBase64
      }
    });
  }
  
  initialParts.push({ text: buildInitialPrompt(evidence) });

  emit('thinking', 'Analyzing failure evidence...');

  const reasoning: string[] = [];
  let diagnosis = '';
  let fix: AgentResult['fix'] | undefined;

  // Maintain conversation history with thought signatures
  const history: any[] = [
    { role: 'user', parts: initialParts }
  ];

  let iterations = 0;
  const maxIterations = 10;

  // Initial request
  let response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: history,
    config: {
      tools: [{ functionDeclarations }],
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      }
    }
  });

  while (iterations < maxIterations) {
    iterations++;
    
    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) {
      break;
    }

    // Process response parts
    const modelParts: any[] = [];
    let hasToolCall = false;

    for (const part of candidate.content.parts) {
      // Handle text response
      if (part.text) {
        emit('thinking', part.text);
        reasoning.push(part.text);
        diagnosis = part.text;
      }

      // Preserve thought signature if present (CRITICAL for Gemini 3)
      const partWithSignature: any = { ...part };
      if ((part as any).thoughtSignature) {
        partWithSignature.thoughtSignature = (part as any).thoughtSignature;
      }
      modelParts.push(partWithSignature);

      // Handle function call
      if (part.functionCall) {
        hasToolCall = true;
        const { name, args } = part.functionCall;

        emit('tool_call', `🔧 Calling ${name}(${JSON.stringify(args)})`);

        const result = await executeToolCall(
          { name: name!, args: args as Record<string, any> },
          repoContext
        );

        // Check if this is a fix proposal
        if (name === 'generate_fix') {
          try {
            const fixData = JSON.parse(result);
            if (fixData.type === 'fix_proposal') {
              fix = {
                filePath: fixData.file_path,
                description: fixData.description,
                diff: fixData.diff
              };
              emit('fix', JSON.stringify(fix));
            }
          } catch {}
        }

        emit('tool_result', result.substring(0, 500) + (result.length > 500 ? '...' : ''));

        // Add model response to history (with thought signatures preserved)
        history.push({ role: 'model', parts: modelParts });

        // Add function response
        history.push({
          role: 'user',
          parts: [{
            functionResponse: {
              name,
              response: { result }
            }
          }]
        });

        // Continue conversation with updated history
        response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: history,
          config: {
            tools: [{ functionDeclarations }],
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MEDIUM
            }
          }
        });
      }
    }

    // If no tool call, add final model response and exit
    if (!hasToolCall) {
      history.push({ role: 'model', parts: modelParts });
      break;
    }

    // Check if we got a fix
    if (fix) {
      // Request final diagnosis after fix
      if (!diagnosis || diagnosis.length === 0) {
        emit('status', 'Requesting final diagnosis...');
        const finalResponse = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [
            ...history,
            { role: 'user', parts: [{ text: 'Provide a brief summary diagnosis of what was wrong and how the fix addresses it.' }] }
          ],
          config: {
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW  // Lower thinking for faster final summary
            }
          }
        });
        const finalCandidate = finalResponse.candidates?.[0];
        if (finalCandidate?.content?.parts) {
          for (const part of finalCandidate.content.parts) {
            if (part.text) {
              diagnosis = part.text;
              reasoning.push(part.text);
              emit('thinking', part.text);
            }
          }
        }
      }
      break;
    }
  }

  // If we have tool calls but no diagnosis, request one
  if (!diagnosis || diagnosis.length === 0) {
    if (history.length > 1) {
      emit('status', 'Requesting final diagnosis...');
      try {
        const finalResponse = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [
            ...history,
            { role: 'user', parts: [{ text: 'Based on your investigation, provide a brief diagnosis of what went wrong.' }] }
          ],
          config: {
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW  // Lower thinking for faster final summary
            }
          }
        });
        const finalCandidate = finalResponse.candidates?.[0];
        if (finalCandidate?.content?.parts) {
          for (const part of finalCandidate.content.parts) {
            if (part.text) {
              diagnosis = part.text;
              reasoning.push(part.text);
              emit('thinking', part.text);
            }
          }
        }
      } catch (error) {
        // Fallback diagnosis
        diagnosis = 'Investigation completed. Review tool call results above for details.';
        reasoning.push('Agent completed investigation using tools.');
      }
    }
  }

  return {
    diagnosis: diagnosis || 'Investigation completed. Review tool results for details.',
    reasoning: reasoning.length > 0 ? reasoning : ['Agent investigation completed.'],
    fix
  };
}

function buildInitialPrompt(evidence: FailureEvidence): string {
  return `You are a senior developer debugging a UI test failure. Your goal is to:
1. Understand what failed
2. Search the codebase to find the relevant code
3. Identify the root cause
4. Generate a fix

## Failure Evidence
- Type: ${evidence.type}
- Failed Selector: ${evidence.selector || 'N/A'}
- Error Message: ${evidence.error}
- URL: ${evidence.url}

## Console Logs
${evidence.consoleLogs.slice(0, 10).join('\n') || 'None'}

## Network Errors
${evidence.networkErrors.slice(0, 5).join('\n') || 'None'}

## Instructions
1. First, analyze the screenshot and error to understand what went wrong
2. Use search_codebase to find where the failed selector/component is defined
3. Use read_file to examine the relevant code
4. Use get_git_history to see recent changes that might have caused this
5. Once you identify the root cause, use generate_fix to propose a solution

Think step-by-step. Use tools to gather evidence before making conclusions.
Start by searching for the failed selector or component name.`;
}