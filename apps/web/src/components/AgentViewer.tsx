import { motion, AnimatePresence } from 'framer-motion';

interface AgentEvent {
  type: string;
  content?: string;
  message?: string;
}

interface AgentViewerProps {
  events: AgentEvent[];
  isRunning: boolean;
}

export function AgentViewer({ events, isRunning }: AgentViewerProps) {
  return (
    <div className="max-w-3xl mx-auto">
      {/* Status Indicator */}
      <div className="flex items-center justify-center gap-4 mb-8">
        {isRunning && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full"
          />
        )}
        <h2 className="text-2xl font-bold">
          {isRunning ? 'Agent Investigating...' : 'Investigation Complete'}
        </h2>
      </div>
      
      {/* Event Stream */}
      <div className="bg-gray-900 rounded-lg p-4 max-h-[500px] overflow-y-auto font-mono text-sm">
        <AnimatePresence>
          {events.map((event, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-2 ${getEventColor(event.type)}`}
            >
              <span className="text-gray-500 mr-2">{getEventIcon(event.type)}</span>
              {event.content || event.message}
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isRunning && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="inline-block w-2 h-4 bg-cyan-500"
          />
        )}
      </div>
    </div>
  );
}

function getEventColor(type: string): string {
  switch (type) {
    case 'status': return 'text-gray-400';
    case 'thinking': return 'text-cyan-400';
    case 'tool_call': return 'text-yellow-400';
    case 'tool_result': return 'text-green-400';
    case 'failure': return 'text-red-400';
    case 'error': return 'text-red-500';
    default: return 'text-gray-300';
  }
}

function getEventIcon(type: string): string {
  switch (type) {
    case 'status': return '⚡';
    case 'thinking': return '🧠';
    case 'tool_call': return '🔧';
    case 'tool_result': return '📄';
    case 'failure': return '❌';
    case 'error': return '💥';
    default: return '•';
  }
}