export const agentTools = [
    {
      name: "search_codebase",
      description: "Search the codebase for files containing a specific pattern (selector, function name, component name, etc.)",
      parametersJsonSchema: {
        type: "object",
        properties: {
          query: { 
            type: "string", 
            description: "Search pattern (e.g., '.checkout-btn', 'handleSubmit', 'CheckoutForm')" 
          },
          file_type: { 
            type: "string", 
            description: "Filter by extension (e.g., 'jsx', 'tsx', 'css', 'js')" 
          }
        },
        required: ["query"]
      }
    },
    {
      name: "read_file",
      description: "Read the full contents of a specific file from the repository",
      parametersJsonSchema: {
        type: "object",
        properties: {
          path: { 
            type: "string", 
            description: "File path relative to repo root (e.g., 'src/components/CheckoutForm.jsx')" 
          }
        },
        required: ["path"]
      }
    },
    {
      name: "get_git_history",
      description: "Get recent commits that modified a specific file, to identify what changed",
      parametersJsonSchema: {
        type: "object",
        properties: {
          path: { 
            type: "string", 
            description: "File path to check history for" 
          },
          limit: { 
            type: "number", 
            description: "Maximum number of commits to return (default: 5)" 
          }
        },
        required: ["path"]
      }
    },
    {
      name: "get_commit_diff",
      description: "Get the diff (changes) for a specific commit to see exactly what was modified",
      parametersJsonSchema: {
        type: "object",
        properties: {
          commit_sha: { 
            type: "string", 
            description: "Git commit SHA or short SHA" 
          }
        },
        required: ["commit_sha"]
      }
    },
    {
      name: "list_directory",
      description: "List files and folders in a directory to understand project structure",
      parametersJsonSchema: {
        type: "object",
        properties: {
          path: { 
            type: "string", 
            description: "Directory path relative to repo root (use '.' for root)" 
          }
        },
        required: ["path"]
      }
    },
    {
      name: "generate_fix",
      description: "Generate a code fix based on the diagnosis. Call this when you have identified the root cause.",
      parametersJsonSchema: {
        type: "object",
        properties: {
          file_path: { 
            type: "string", 
            description: "Path to the file that needs to be fixed" 
          },
          description: { 
            type: "string", 
            description: "Description of what fix is needed" 
          },
          original_code: {
            type: "string",
            description: "The original code that needs to be changed"
          },
          fixed_code: {
            type: "string",
            description: "The corrected code"
          }
        },
        required: ["file_path", "description", "original_code", "fixed_code"]
      }
    }
  ];