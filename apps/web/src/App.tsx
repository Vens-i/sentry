import { useAgentStream } from './hooks/useAgentStream';
import { FlowConfig } from './components/FlowConfig.tsx';
import { AgentViewer } from './components/AgentViewer.tsx';
import { EvidenceGallery } from './components/EvidenceGallery.tsx';
import { DiffViewer } from './components/DiffViewer.tsx';

function App() {
  const { state, runCheck, reset } = useAgentStream();
  
  const handleRunCheck = (config: {
    url: string;
    flowDescription: string;
    repoUrl: string;
  }) => {
    runCheck(config);
  };
  
  const handleReset = () => {
    reset();
  };
  
  // Map hook status to display states
  const displayState = state.status === 'idle' ? 'config' : 
                       state.status === 'running' ? 'running' : 
                       'results';
  
  const hasFailure = state.status === 'failure';
  const hasSuccess = state.status === 'success';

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
          
          {displayState !== 'config' && (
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
        {displayState === 'config' && (
          <FlowConfig onSubmit={handleRunCheck} />
        )}
        
        {displayState === 'running' && (
          <AgentViewer events={state.events} isRunning={state.status === 'running'} />
        )}
        
        {displayState === 'results' && (
          <div className="space-y-6">
            {/* Status Banner */}
            <div className={`p-4 rounded-lg ${
              hasSuccess
                ? 'bg-emerald-500/20 border border-emerald-500/50' 
                : 'bg-red-500/20 border border-red-500/50'
            }`}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {hasSuccess ? '✅' : '❌'}
                </span>
                <div>
                  <h2 className="font-semibold">
                    {hasSuccess ? 'All Checks Passed' : 'Failure Detected'}
                  </h2>
                  {hasFailure && state.events.find(e => e.type === 'error') && (
                    <p className="text-sm text-gray-300">
                      {state.events.find(e => e.type === 'error')?.message || 'An error occurred'}
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Evidence - only show on failure */}
            {hasFailure && state.screenshot && (
              <EvidenceGallery screenshot={state.screenshot} />
            )}
            
            {/* Diagnosis */}
            {state.diagnosis && (
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="font-semibold mb-4">🔍 Diagnosis</h3>
                <pre className="text-sm text-gray-300 whitespace-pre-wrap">
                  {state.diagnosis}
                </pre>
              </div>
            )}
            
            {/* Fix with Diff */}
            {state.fix && (
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="font-semibold mb-2">🔧 Proposed Fix</h3>
                <p className="text-sm text-gray-400 mb-4">{state.fix.description}</p>
                <p className="text-xs text-gray-500 mb-4">File: {state.fix.filePath}</p>
                <DiffViewer diff={state.fix.diff} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;