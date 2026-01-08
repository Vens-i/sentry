import simpleGit, { SimpleGit } from 'simple-git';
import * as fs from 'fs/promises';
import * as path from 'path';

const REPOS_DIR = '/tmp/sentry-repos';

interface RepoContext {
  localPath: string;
  git: SimpleGit;
}

const repoCache = new Map<string, RepoContext>();

export async function cloneOrPullRepo(repoUrl: string): Promise<RepoContext> {
  // Extract repo name from URL
  const repoName = repoUrl.split('/').slice(-2).join('-').replace('.git', '');
  const localPath = path.join(REPOS_DIR, repoName);
  
  // Check cache
  if (repoCache.has(repoUrl)) {
    const cached = repoCache.get(repoUrl)!;
    await cached.git.pull();
    return cached;
  }
  
  // Ensure directory exists
  await fs.mkdir(REPOS_DIR, { recursive: true });
  
  // Check if already cloned
  try {
    await fs.access(localPath);
    const git = simpleGit(localPath);
    await git.pull();
    const context = { localPath, git };
    repoCache.set(repoUrl, context);
    return context;
  } catch {
    // Clone fresh
    const git = simpleGit();
    await git.clone(repoUrl, localPath);
    const repoGit = simpleGit(localPath);
    const context = { localPath, git: repoGit };
    repoCache.set(repoUrl, context);
    return context;
  }
}

export async function searchCodebase(
  repoPath: string, 
  query: string, 
  fileType?: string
): Promise<Array<{ file: string; matches: string[] }>> {
  const results: Array<{ file: string; matches: string[] }> = [];
  
  async function searchDir(dir: string) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relativePath = path.relative(repoPath, fullPath);
      
      // Skip hidden files and node_modules
      if (entry.name.startsWith('.') || entry.name === 'node_modules') {
        continue;
      }
      
      if (entry.isDirectory()) {
        await searchDir(fullPath);
      } else if (entry.isFile()) {
        // Filter by file type if specified
        if (fileType && !entry.name.endsWith(`.${fileType}`)) {
          continue;
        }
        
        try {
          const content = await fs.readFile(fullPath, 'utf-8');
          if (content.includes(query)) {
            // Extract matching lines
            const lines = content.split('\n');
            const matches = lines
              .map((line, i) => ({ line, num: i + 1 }))
              .filter(({ line }) => line.includes(query))
              .map(({ line, num }) => `Line ${num}: ${line.trim()}`);
            
            results.push({ file: relativePath, matches });
          }
        } catch {
          // Skip binary files
        }
      }
    }
  }
  
  await searchDir(repoPath);
  return results;
}

export async function readFile(repoPath: string, filePath: string): Promise<string> {
  const fullPath = path.join(repoPath, filePath);
  return fs.readFile(fullPath, 'utf-8');
}

export async function getGitHistory(
  git: SimpleGit, 
  filePath: string, 
  limit = 5
): Promise<Array<{ sha: string; message: string; date: string; author: string }>> {
  const log = await git.log({ file: filePath, maxCount: limit });
  return log.all.map(commit => ({
    sha: commit.hash.substring(0, 7),
    message: commit.message,
    date: commit.date,
    author: commit.author_name
  }));
}

export async function getCommitDiff(git: SimpleGit, commitSha: string): Promise<string> {
  const diff = await git.show([commitSha, '--stat', '-p']);
  return diff;
}

export async function listDirectory(
  repoPath: string, 
  dirPath: string
): Promise<Array<{ name: string; type: 'file' | 'directory' }>> {
  const fullPath = path.join(repoPath, dirPath);
  const entries = await fs.readdir(fullPath, { withFileTypes: true });
  
  return entries
    .filter(e => !e.name.startsWith('.') && e.name !== 'node_modules')
    .map(e => ({
      name: e.name,
      type: e.isDirectory() ? 'directory' : 'file'
    }));
}