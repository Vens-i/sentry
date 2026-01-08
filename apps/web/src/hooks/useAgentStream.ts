import { useState, useCallback } from 'react';

interface AgentEvent {
  type: string;
  content?: string;
  message?: string;
  steps?: any[];
  screenshot?: string;
  text?: string;
  reasoning?: string[];
  filePath?: string;
  description?: string;
  diff?: string;
}

interface AgentState {
  status: 'idle' | 'running' | 'success' | 'failure';
  events: AgentEvent[];
  screenshot?: string;
  diagnosis?: string;
  fix?: {
    filePath: string;
    description: string;
    diff: string;
  };
}

export function useAgentStream() {
  const [state, setState] = useState<AgentState>({
    status: 'idle',
    events: []
  });

  const runCheck = useCallback(async (config: {
    url: string;
    flowDescription: string;
    repoUrl: string;
  }) => {
    setState({ status: 'running', events: [] });
    
    const params = new URLSearchParams({
      url: config.url,
      flow: config.flowDescription,
      repo: config.repoUrl
    });
    
    const eventSource = new EventSource(
      `http://localhost:3001/api/stream/check?${params}`
    );
    
    eventSource.addEventListener('status', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        events: [...prev.events, { type: 'status', message: data.message }]
      }));
    });
    
    eventSource.addEventListener('thinking', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        events: [...prev.events, { type: 'thinking', content: data.content }]
      }));
    });
    
    eventSource.addEventListener('tool_call', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        events: [...prev.events, { type: 'tool_call', content: data.content }]
      }));
    });
    
    eventSource.addEventListener('tool_result', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        events: [...prev.events, { type: 'tool_result', content: data.content }]
      }));
    });
    
    eventSource.addEventListener('failure', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        screenshot: data.screenshot,
        events: [...prev.events, { type: 'failure', message: data.message }]
      }));
    });
    
    eventSource.addEventListener('success', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        status: 'success',
        screenshot: data.screenshot
      }));
      eventSource.close();
    });
    
    eventSource.addEventListener('diagnosis', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        diagnosis: data.text
      }));
    });
    
    eventSource.addEventListener('fix', (e) => {
      const data = JSON.parse(e.data);
      setState(prev => ({
        ...prev,
        fix: {
          filePath: data.filePath,
          description: data.description,
          diff: data.diff
        }
      }));
    });
    
    eventSource.addEventListener('done', () => {
      setState(prev => ({
        ...prev,
        status: prev.status === 'running' ? 'failure' : prev.status
      }));
      eventSource.close();
    });
    
    eventSource.addEventListener('error', () => {
      setState(prev => ({
        ...prev,
        status: 'failure',
        events: [...prev.events, { type: 'error', message: 'Connection lost' }]
      }));
      eventSource.close();
    });
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle', events: [] });
  }, []);

  return { state, runCheck, reset };
}