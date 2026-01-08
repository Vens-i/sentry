import { useState } from 'react';
import { FlowConfig } from './components/FlowConfig.tsx';
import { AgentViewer } from './components/AgentViewer.tsx';
import { EvidenceGallery } from './components/EvidenceGallery.tsx';
import { DiffViewer } from './components/DiffViewer.tsx';

type AppState = 'config' | 'running' | 'results';

interface CheckResult {
  success: boolean;
  screenshot?: string;
  error?: string;
  diagnosis?: string;
  diff?: string;
}

function App() {
  const [state, setState] = useState<AppState>('config');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [agentLogs, setAgentLogs] = useState<string[]>([]);
  
  const handleRunCheck = async (config: {
    url: string;
    flowDescription: string;
    repoUrl: string;
  }) => {
    setState('running');
    setAgentLogs([]);
    
    try {
      // For now, simple fetch. Later: SSE for streaming
      const response = await fetch('http://localhost:3001/api/check/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      
      const data = await response.json();
      if (!response.ok) {
        setResult({ 
          success: false, 
          error: data.error || `HTTP ${response.status}: ${response.statusText}` 
        });
      } else {
        setResult(data);
      }
      setState('results');
    } catch (error) {
      setResult({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      setState('results');
    }
  };
  
  const handleReset = () => {
    setState('config');
    setResult(null);
    setAgentLogs([]);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-lg flex items-center justify-center">
              🛡️
            </div>
            <div>
              <h1 className="text-xl font-bold">Sentry</h1>
              <p className="text-sm text-gray-400">AI Form Monitor</p>
            </div>
          </div>
          
          {state !== 'config' && (
            <button
              onClick={handleReset}
              className="px-4 py-2 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition"
            >
              New Check
            </button>
          )}
        </div>
      </header>
      
      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-6">
        {state === 'config' && (
          <FlowConfig onSubmit={handleRunCheck} />
        )}
        
        {state === 'running' && (
          <AgentViewer logs={agentLogs} />
        )}
        
        {state === 'results' && result && (
          <div className="space-y-6">
            {/* Status Banner */}
            <div className={`p-4 rounded-lg ${
              result.success 
                ? 'bg-emerald-500/20 border border-emerald-500/50' 
                : 'bg-red-500/20 border border-red-500/50'
            }`}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {result.success ? '✅' : '❌'}
                </span>
                <div>
                  <h2 className="font-semibold">
                    {result.success ? 'All Checks Passed' : 'Failure Detected'}
                  </h2>
                  {result.error && (
                    <p className="text-sm text-gray-300">{result.error}</p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Evidence - only show on failure */}
            {!result.success && result.screenshot && (
              <EvidenceGallery screenshot={result.screenshot} />
            )}
            
            {/* Diagnosis - Day 2 */}
            {result.diagnosis && (
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="font-semibold mb-4">🔍 Diagnosis</h3>
                <pre className="text-sm text-gray-300 whitespace-pre-wrap">
                  {result.diagnosis}
                </pre>
              </div>
            )}
            
            {/* Diff - Day 2 */}
            {result.diff && (
              <DiffViewer diff={result.diff} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;