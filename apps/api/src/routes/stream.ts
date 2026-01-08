import { Router } from 'express';
import { executeFlow } from '../services/playwright';
import { parseFlowDescription } from '../services/flow-parser';
import { runDiagnosticAgent } from '../services/agent';

const router = Router();

router.get('/check', async (req, res) => {
  // Set up SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  const send = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  
  try {
    const { url, flow, repo } = req.query as { 
      url: string; 
      flow: string; 
      repo: string; 
    };
    
    // Step 1: Parse flow
    send('status', { message: 'Parsing flow description...' });
    const steps = await parseFlowDescription(flow, url);
    send('steps', { steps });
    
    // Step 2: Execute flow
    send('status', { message: 'Executing flow...' });
    const result = await executeFlow(url, steps);
    
    if (result.success) {
      send('success', { 
        message: 'All checks passed!',
        screenshot: result.screenshot 
      });
      send('done', {});
      return res.end();
    }
    
    // Step 3: Run diagnostic agent
    send('failure', { 
      message: result.error,
      screenshot: result.screenshot,
      step: result.failedStep
    });
    
    send('status', { message: 'Starting diagnostic agent...' });
    
    const agentResult = await runDiagnosticAgent(
      {
        type: result.error?.includes('selector') ? 'selector_not_found' : 'unknown',
        selector: steps[result.failedStep!]?.selector,
        error: result.error || 'Unknown error',
        screenshotBase64: result.screenshot,
        consoleLogs: result.consoleLogs,
        networkErrors: result.networkErrors,
        url
      },
      repo,
      (event) => send(event.type, { content: event.content })
    );
    
    // Send final results
    send('diagnosis', { 
      text: agentResult.diagnosis,
      reasoning: agentResult.reasoning
    });
    
    if (agentResult.fix) {
      send('fix', agentResult.fix);
    }
    
    send('done', {});
    
  } catch (error) {
    send('error', { 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    res.end();
  }
});

export default router;
