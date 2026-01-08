interface DiffViewerProps {
    diff: string;
  }
  
  export function DiffViewer({ diff }: DiffViewerProps) {
    // Simple diff display - enhance with Monaco in Day 2
    return (
      <div className="bg-gray-900 rounded-lg p-6">
        <h3 className="font-semibold mb-4">🔧 Proposed Fix</h3>
        <pre className="text-sm font-mono overflow-x-auto p-4 bg-gray-950 rounded">
          {diff}
        </pre>
      </div>
    );
  }