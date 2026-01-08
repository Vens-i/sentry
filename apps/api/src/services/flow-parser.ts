import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY!});

interface FlowStep {
  action: 'goto' | 'fill' | 'click' | 'wait' | 'assert';
  selector?: string;
  value?: string;
  url?: string;
}

export async function parseFlowDescription(
  description: string,
  targetUrl: string
): Promise<FlowStep[]> {
  const prompt = `You are a Playwright test generator. Convert this natural language flow description into a JSON array of test steps.

Target URL: ${targetUrl}

Flow Description:
${description}

Return ONLY a valid JSON array with steps. Each step must have:
- action: "fill" | "click" | "wait" | "assert"
- selector: CSS selector (use semantic selectors like [name="email"], .checkout-btn, #success-message)
- value: (only for fill actions)

Example output:
[
  {"action": "fill", "selector": "[name=\\"email\\"]", "value": "test@example.com"},
  {"action": "fill", "selector": "[name=\\"name\\"]", "value": "John Doe"},
  {"action": "click", "selector": ".checkout-btn"},
  {"action": "wait", "selector": "#success-message"}
]

Generate steps for the described flow:`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
  });
  const text = response.text ?? '';

  if (!text) {
    throw new Error('Gemini API returned empty text response.');
  }
  
  // Extract JSON from response
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Failed to parse flow steps from AI response');
  }
  
  return JSON.parse(jsonMatch[0]) as FlowStep[];
}