// File system utilities
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, basename, extname, dirname } from 'path';
import type { FileEntry } from '../core/types';

// List directory contents
export function listDirectory(dirPath: string): FileEntry[] {
  try {
    const entries = readdirSync(dirPath);
    const files: FileEntry[] = [];

    for (const name of entries) {
      // Skip hidden files by default
      if (name.startsWith('.')) continue;

      const fullPath = join(dirPath, name);
      try {
        const stat = statSync(fullPath);
        files.push({
          name,
          path: fullPath,
          isDirectory: stat.isDirectory(),
          size: stat.size,
          modified: stat.mtime,
        });
      } catch {
        // Skip files we can't access
      }
    }

    // Sort: directories first, then alphabetically
    return files.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  } catch (error) {
    return [];
  }
}

// Read file contents
export function readFile(filePath: string): string | null {
  try {
    return readFileSync(filePath, 'utf-8');
  } catch {
    return null;
  }
}

// Write file contents
export function writeFile(filePath: string, content: string): boolean {
  try {
    writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch {
    return false;
  }
}

// Check if file exists
export function fileExists(filePath: string): boolean {
  return existsSync(filePath);
}

// Create a directory (with recursive option)
export function makeDirectory(dirPath: string): { success: boolean; error?: string } {
  try {
    if (existsSync(dirPath)) {
      return { success: false, error: 'Directory already exists' };
    }
    mkdirSync(dirPath, { recursive: true });
    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create directory' 
    };
  }
}

// Get file extension
export function getExtension(filePath: string): string {
  return extname(filePath).slice(1).toLowerCase();
}

// Get language from file extension
export function getLanguage(filePath: string): string {
  const ext = getExtension(filePath);
  const languageMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    rb: 'ruby',
    rs: 'rust',
    go: 'go',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    h: 'c',
    hpp: 'cpp',
    css: 'css',
    scss: 'scss',
    html: 'html',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    md: 'markdown',
    sh: 'bash',
    bash: 'bash',
    zsh: 'bash',
    sql: 'sql',
    xml: 'xml',
    toml: 'toml',
  };
  return languageMap[ext] || 'text';
}

// Format file size
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let size = bytes;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}

// Get parent directory
export function getParentDirectory(dirPath: string): string {
  return dirname(dirPath);
}

// Get filename from path
export function getFilename(filePath: string): string {
  return basename(filePath);
}

// Resolve path (handle relative paths)
export function resolvePath(basePath: string, relativePath: string): string {
  if (relativePath.startsWith('/')) {
    return relativePath;
  }
  if (relativePath.startsWith('~')) {
    return join(process.env.HOME || '', relativePath.slice(1));
  }
  return join(basePath, relativePath);
}

// Search for files matching pattern (simple glob)
export function searchFiles(
  dirPath: string,
  pattern: string,
  maxDepth: number = 5
): FileEntry[] {
  const results: FileEntry[] = [];
  const regex = new RegExp(pattern.replace(/\*/g, '.*'), 'i');

  function search(currentPath: string, depth: number) {
    if (depth > maxDepth) return;

    try {
      const entries = readdirSync(currentPath);
      for (const name of entries) {
        if (name.startsWith('.')) continue;

        const fullPath = join(currentPath, name);
        try {
          const stat = statSync(fullPath);
          const isDir = stat.isDirectory();

          if (regex.test(name)) {
            results.push({
              name,
              path: fullPath,
              isDirectory: isDir,
              size: stat.size,
              modified: stat.mtime,
            });
          }

          if (isDir) {
            search(fullPath, depth + 1);
          }
        } catch {
          // Skip inaccessible
        }
      }
    } catch {
      // Skip inaccessible directories
    }
  }

  search(dirPath, 0);
  return results.slice(0, 100); // Limit results
}

// Search file contents for pattern
export function searchInFiles(
  dirPath: string,
  pattern: string,
  maxDepth: number = 5
): Array<{ file: string; line: number; content: string }> {
  const results: Array<{ file: string; line: number; content: string }> = [];
  const regex = new RegExp(pattern, 'gi');

  function search(currentPath: string, depth: number) {
    if (depth > maxDepth || results.length >= 50) return;

    try {
      const entries = readdirSync(currentPath);
      for (const name of entries) {
        if (name.startsWith('.') || name === 'node_modules') continue;

        const fullPath = join(currentPath, name);
        try {
          const stat = statSync(fullPath);

          if (stat.isDirectory()) {
            search(fullPath, depth + 1);
          } else if (stat.size < 1024 * 1024) {
            // Only search files < 1MB
            const content = readFileSync(fullPath, 'utf-8');
            const lines = content.split('\n');
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i];
              if (line && regex.test(line)) {
                results.push({
                  file: fullPath,
                  line: i + 1,
                  content: line.trim().slice(0, 100),
                });
                if (results.length >= 50) return;
              }
            }
          }
        } catch {
          // Skip
        }
      }
    } catch {
      // Skip
    }
  }

  search(dirPath, 0);
  return results;
}
