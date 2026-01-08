interface AgentViewerProps {
    logs: string[];
  }
  
  export function AgentViewer({ logs }: AgentViewerProps) {
    return (
      <div className="max-w-2xl mx-auto text-center">
        <div className="animate-pulse mb-8">
          <div className="w-20 h-20 mx-auto bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-full flex items-center justify-center text-3xl">
            🔍
          </div>
        </div>
        
        <h2 className="text-2xl font-bold mb-2">Agent Running...</h2>
        <p className="text-gray-400 mb-8">Executing flow and analyzing results</p>
        
        {/* Logs will stream here in Day 2 */}
        <div className="bg-gray-900 rounded-lg p-4 text-left font-mono text-sm">
          {logs.length === 0 ? (
            <span className="text-gray-500">Initializing...</span>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="text-emerald-400">{log}</div>
            ))
          )}
        </div>
      </div>
    );
  }