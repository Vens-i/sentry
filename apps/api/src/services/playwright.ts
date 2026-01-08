import { chromium, Browser, Page } from 'playwright';

interface FlowStep {
  action: 'goto' | 'fill' | 'click' | 'wait' | 'assert';
  selector?: string;
  value?: string;
  url?: string;
  timeout?: number;
}

interface FlowResult {
  success: boolean;
  steps: StepResult[];
  screenshot?: string;  // Base64
  consoleLogs: string[];
  networkErrors: string[];
  failedStep?: number;
  error?: string;
  domSnapshot?: string;
  failedSelector?: string;
  timestamp: string;
  pageUrl: string;
}

interface StepResult {
  step: number;
  action: string;
  success: boolean;
  duration: number;
  error?: string;
}

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }
  return browser;
}

export async function executeFlow(
  url: string,
  steps: FlowStep[]
): Promise<FlowResult> {
  const browser = await getBrowser();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();
  
  const consoleLogs: string[] = [];
  const networkErrors: string[] = [];
  const stepResults: StepResult[] = [];
  
  // Capture console logs
  page.on('console', msg => {
    consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
  });
  
  // Capture network errors
  page.on('requestfailed', request => {
    networkErrors.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText}`);
  });
  
  let success = true;
  let failedStep: number | undefined;
  let error: string | undefined;
  let screenshot: string | undefined;
  let pageUrl = url; // Default to initial URL
  let domSnapshot: string | undefined;
  let failedSelector: string | undefined;
  
  try {
    // Navigate to URL first
    await page.goto(url, { waitUntil: 'networkidle' });
    
    // Execute each step
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const startTime = Date.now();
      
      try {
        await executeStep(page, step);
        
        stepResults.push({
          step: i,
          action: step.action,
          success: true,
          duration: Date.now() - startTime
        });
      } catch (stepError) {
        success = false;
        failedStep = i;
        error = stepError instanceof Error ? stepError.message : String(stepError);
        
        stepResults.push({
          step: i,
          action: step.action,
          success: false,
          duration: Date.now() - startTime,
          error
        });
        
        // Add before screenshot on failure:
        domSnapshot = await page.content();
        failedSelector = step.selector;
        
        // Take screenshot on failure
        const screenshotBuffer = await page.screenshot({ fullPage: true });
        screenshot = screenshotBuffer.toString('base64');
        
        break;
      }
    }
    
    // Capture final page URL
    pageUrl = page.url();
    
  } catch (e) {
    success = false;
    error = e instanceof Error ? e.message : String(e);
    
    // Attempt screenshot even on catastrophic failure
    try {
      const screenshotBuffer = await page.screenshot({ fullPage: true });
      screenshot = screenshotBuffer.toString('base64');
      // Try to capture URL even on error
      pageUrl = page.url();
    } catch {}
  } finally {
    await context.close();
  }
  
  return {
    success,
    steps: stepResults,
    screenshot,
    consoleLogs,
    networkErrors,
    failedStep,
    error,
    domSnapshot,
    failedSelector,
    timestamp: new Date().toISOString(),
    pageUrl
  };
}

async function executeStep(page: Page, step: FlowStep): Promise<void> {
  const timeout = step.timeout || 10000;
  
  switch (step.action) {
    case 'goto':
      if (step.url) {
        await page.goto(step.url, { waitUntil: 'networkidle', timeout });
      }
      break;
      
    case 'fill':
      if (step.selector && step.value !== undefined) {
        await page.waitForSelector(step.selector, { timeout });
        await page.fill(step.selector, step.value);
      }
      break;
      
    case 'click':
      if (step.selector) {
        await page.waitForSelector(step.selector, { timeout });
        await page.click(step.selector);
      }
      break;
      
    case 'wait':
      if (step.selector) {
        await page.waitForSelector(step.selector, { 
          timeout,
          state: 'visible'
        });
      }
      break;
      
    case 'assert':
      if (step.selector) {
        const element = await page.waitForSelector(step.selector, { timeout });
        if (!element) {
          throw new Error(`Assertion failed: ${step.selector} not found`);
        }
      }
      break;
  }
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}