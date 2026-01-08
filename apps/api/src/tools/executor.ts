import { 
    cloneOrPullRepo, 
    searchCodebase, 
    readFile, 
    getGitHistory,
    getCommitDiff,
    listDirectory 
  } from '../services/github';
  import { diffLines, createPatch } from 'diff';
  
  interface ToolCall {
    name: string;
    args: Record<string, any>;
  }
  
  interface RepoContext {
    localPath: string;
    git: any;
  }
  
  export async function executeToolCall(
    tool: ToolCall, 
    repoContext: RepoContext
  ): Promise<string> {
    const { name, args } = tool;
    const { localPath, git } = repoContext;
    
    try {
      switch (name) {
        case 'search_codebase': {
          const results = await searchCodebase(localPath, args.query, args.file_type);
          if (results.length === 0) {
            return `No files found containing "${args.query}"`;
          }
          return results.map(r => 
            `📁 ${r.file}\n${r.matches.join('\n')}`
          ).join('\n\n');
        }
        
        case 'read_file': {
          const content = await readFile(localPath, args.path);
          return `📄 ${args.path}\n\`\`\`\n${content}\n\`\`\``;
        }
        
        case 'get_git_history': {
          const history = await getGitHistory(git, args.path, args.limit || 5);
          if (history.length === 0) {
            return `No git history found for ${args.path}`;
          }
          return history.map(c => 
            `• ${c.sha} - ${c.message} (${c.author}, ${c.date})`
          ).join('\n');
        }
        
        case 'get_commit_diff': {
          const diff = await getCommitDiff(git, args.commit_sha);
          return `📝 Commit ${args.commit_sha}\n\`\`\`diff\n${diff}\n\`\`\``;
        }
        
        case 'list_directory': {
          const entries = await listDirectory(localPath, args.path);
          return entries.map(e => 
            `${e.type === 'directory' ? '📁' : '📄'} ${e.name}`
          ).join('\n');
        }
        
        case 'generate_fix': {
          // This is a terminal action - the agent is proposing a fix
          return JSON.stringify({
            type: 'fix_proposal',
            file_path: args.file_path,
            description: args.description,
            diff: createUnifiedDiff(args.file_path, args.original_code, args.fixed_code)
          });
        }
        
        default:
          return `Unknown tool: ${name}`;
      }
    } catch (error) {
      return `Error executing ${name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }
  
  function createUnifiedDiff(filePath: string, original: string, fixed: string): string {
    
    return createPatch(filePath, original, fixed);
  }