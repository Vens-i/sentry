import { Router } from 'express';
import { executeFlow } from '../services/playwright';
import { parseFlowDescription } from '../services/flow-parser';
import { analyzeFailure } from '../services/gemini';

const router = Router();

interface CheckRequest {
  url: string;
  flowDescription: string;
  repoUrl?: string;
}

router.post('/run', async (req, res) => {
  try {
    const { url, flowDescription, repoUrl } = req.body as CheckRequest;
    
    // Step 1: Parse natural language into steps
    console.log('Parsing flow description...');
    const steps = await parseFlowDescription(flowDescription, url);
    console.log('Generated steps:', steps);
    
    // Step 2: Execute the flow
    console.log('Executing flow...');
    const result = await executeFlow(url, steps);
    
    // Step 3: Analyze failure if needed and return result
    if (!result.success) {
      console.log('Analyzing failure with Gemini...');
      
      const diagnosis = await analyzeFailure({
        type: result.error?.includes('selector') ? 'selector_not_found' : 'unknown',
        selector: steps[result.failedStep!]?.selector,
        error: result.error || 'Unknown error',
        screenshotBase64: result.screenshot,
        consoleLogs: result.consoleLogs,
        networkErrors: result.networkErrors,
        domSnapshot: result.domSnapshot,
        url
      });
      
      res.json({
        ...result,
        generatedSteps: steps,
        diagnosis
      });
    } else {
      res.json({
        ...result,
        generatedSteps: steps
      });
    }
    
  } catch (error) {
    console.error('Check error:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export default router;