import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY!});

interface FailureEvidence {
  type: string;           // 'selector_not_found' | 'network_error' | 'timeout'
  selector?: string;
  error: string;
  screenshotBase64?: string;
  consoleLogs: string[];
  networkErrors: string[];
  domSnapshot?: string;
  url: string;
}

/**
 * If Playwright screenshot is a data URL, strip the prefix.
 * Gemini expects the base64 payload only. :contentReference[oaicite:1]{index=1}
 */
function normalizeBase64Image(b64: string) {
    // handles: "data:image/png;base64,AAAA..."
    return b64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").trim();
  }
  
  export async function analyzeFailure(evidence: FailureEvidence): Promise<string> {
    //Build the prompt text part
    const promptText = `You are a senior developer debugging a UI test failure.
  
        ## Failure Evidence
        - Type: ${evidence.type}
        - Selector: ${evidence.selector || "N/A"}
        - Error: ${evidence.error}
        - URL: ${evidence.url}
        
        ## Console Logs
        ${(evidence.consoleLogs && evidence.consoleLogs.length ? evidence.consoleLogs : ["None"]).join("\n")}
        
        ## Network Errors
        ${(evidence.networkErrors && evidence.networkErrors.length ? evidence.networkErrors : ["None"]).join("\n")}
        
        ${evidence.domSnapshot ? `## DOM Snapshot\n${evidence.domSnapshot}\n` : ""}
        
        ## Task
        Analyze this failure and provide:
        1. A clear explanation of what went wrong
        2. The likely root cause
        3. What code changes might have caused this
        4. Suggestions for investigation
        
        Be specific and actionable. Think step-by-step.`;
  
    const parts: any[] = [];
  
    if (evidence.screenshotBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/png",
          data: normalizeBase64Image(evidence.screenshotBase64),
        },
      });
    }
  
    parts.push({ text: promptText });
  
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // or "gemini-3-pro-preview" for deeper reasoning :contentReference[oaicite:4]{index=4}
      contents: parts,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });
  
    // 4) In the new SDK, the top-level response has .text
    return response.text ?? "";
  }