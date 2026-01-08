import { useState } from 'react';

interface FlowConfigProps {
  onSubmit: (config: {
    url: string;
    flowDescription: string;
    repoUrl: string;
  }) => void;
}

export function FlowConfig({ onSubmit }: FlowConfigProps) {
  const [url, setUrl] = useState('');
  const [flowDescription, setFlowDescription] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  
  // Pre-fill with demo values
  const fillDemo = () => {
    setUrl('https://demo-site-woad.vercel.app/checkout.html');
    setFlowDescription(
      'Fill email with test@example.com, fill name with John Doe, fill card with 4242424242424242, click the checkout button, verify success message appears'
    );
    setRepoUrl('https://github.com/vens-i/sentry-demo-form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ url, flowDescription, repoUrl });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Configure Your Check</h2>
        <p className="text-gray-400">
          Describe the user flow you want to monitor
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">
            Target URL
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yoursite.com/checkout"
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:border-cyan-500 focus:outline-none transition"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">
            Flow Description
          </label>
          <textarea
            value={flowDescription}
            onChange={(e) => setFlowDescription(e.target.value)}
            placeholder="Fill email with test@example.com, click submit button, verify success message appears..."
            rows={4}
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:border-cyan-500 focus:outline-none transition resize-none"
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            Describe the steps in plain English. AI will convert to test steps.
          </p>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">
            GitHub Repository (for fix generation)
          </label>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/user/repo"
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:border-cyan-500 focus:outline-none transition"
          />
        </div>
        
        <div className="flex gap-4">
          <button
            type="button"
            onClick={fillDemo}
            className="px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition"
          >
            Load Demo
          </button>
          
          <button
            type="submit"
            className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 rounded-lg font-semibold transition"
          >
            Run Check 🚀
          </button>
        </div>
      </form>
    </div>
  );
}