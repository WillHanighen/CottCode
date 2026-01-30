// Tool executor - handles executing agent tools
import { spawn } from 'child_process';
import { join, isAbsolute } from 'path';
import {
  readFile,
  writeFile,
  listDirectory,
  searchFiles,
  searchInFiles,
  fileExists,
} from '../utils/files';
import type { ToolName } from './tools';

export interface ToolResult {
  success: boolean;
  output: string;
  error?: string;
}

// Resolve path relative to working directory
function resolvePath(path: string, workingDir: string): string {
  if (!path) return workingDir;
  if (isAbsolute(path)) return path;
  if (path.startsWith('~')) {
    return join(process.env.HOME || '', path.slice(1));
  }
  return join(workingDir, path);
}

// Execute a tool by name with given arguments
export async function executeTool(
  name: ToolName,
  args: Record<string, unknown>,
  workingDir: string
): Promise<ToolResult> {
  try {
    switch (name) {
      case 'read_file': {
        const path = resolvePath(args.path as string, workingDir);
        if (!fileExists(path)) {
          return {
            success: false,
            output: '',
            error: `File not found: ${path}`,
          };
        }
        const content = readFile(path);
        if (content === null) {
          return {
            success: false,
            output: '',
            error: `Could not read file: ${path}`,
          };
        }
        return {
          success: true,
          output: content,
        };
      }

      case 'write_file': {
        const path = resolvePath(args.path as string, workingDir);
        const content = args.content as string;
        const success = writeFile(path, content);
        if (!success) {
          return {
            success: false,
            output: '',
            error: `Could not write to file: ${path}`,
          };
        }
        return {
          success: true,
          output: `Successfully wrote ${content.length} bytes to ${path}`,
        };
      }

      case 'edit_file': {
        const path = resolvePath(args.path as string, workingDir);
        const oldText = args.old_text as string;
        const newText = args.new_text as string;

        if (!fileExists(path)) {
          return {
            success: false,
            output: '',
            error: `File not found: ${path}`,
          };
        }

        const content = readFile(path);
        if (content === null) {
          return {
            success: false,
            output: '',
            error: `Could not read file: ${path}`,
          };
        }

        if (!content.includes(oldText)) {
          return {
            success: false,
            output: '',
            error: `Could not find the specified text in ${path}. Make sure old_text matches exactly.`,
          };
        }

        const newContent = content.replace(oldText, newText);
        const success = writeFile(path, newContent);
        if (!success) {
          return {
            success: false,
            output: '',
            error: `Could not write to file: ${path}`,
          };
        }
        return {
          success: true,
          output: `Successfully edited ${path}`,
        };
      }

      case 'list_directory': {
        const path = resolvePath((args.path as string) || '.', workingDir);
        const entries = listDirectory(path);
        if (entries.length === 0) {
          return {
            success: true,
            output: 'Directory is empty or does not exist',
          };
        }
        const output = entries
          .map((e) => `${e.isDirectory ? '📁' : '📄'} ${e.name}`)
          .join('\n');
        return {
          success: true,
          output,
        };
      }

      case 'search_files': {
        const pattern = args.pattern as string;
        const path = resolvePath((args.path as string) || '.', workingDir);
        const results = searchFiles(path, pattern);
        if (results.length === 0) {
          return {
            success: true,
            output: 'No files found matching pattern',
          };
        }
        const output = results
          .map((e) => `${e.isDirectory ? '📁' : '📄'} ${e.path}`)
          .join('\n');
        return {
          success: true,
          output: `Found ${results.length} files:\n${output}`,
        };
      }

      case 'search_in_files': {
        const pattern = args.pattern as string;
        const path = resolvePath((args.path as string) || '.', workingDir);
        const results = searchInFiles(path, pattern);
        if (results.length === 0) {
          return {
            success: true,
            output: 'No matches found',
          };
        }
        const output = results
          .map((r) => `${r.file}:${r.line}: ${r.content}`)
          .join('\n');
        return {
          success: true,
          output: `Found ${results.length} matches:\n${output}`,
        };
      }

      case 'run_command': {
        const command = args.command as string;
        const cwd = resolvePath(
          (args.working_directory as string) || '.',
          workingDir
        );

        return new Promise((resolve) => {
          const proc = spawn('sh', ['-c', command], {
            cwd,
            env: process.env,
          });

          let stdout = '';
          let stderr = '';

          proc.stdout.on('data', (data) => {
            stdout += data.toString();
          });

          proc.stderr.on('data', (data) => {
            stderr += data.toString();
          });

          // Timeout after 30 seconds
          const timeout = setTimeout(() => {
            proc.kill();
            resolve({
              success: false,
              output: stdout,
              error: 'Command timed out after 30 seconds',
            });
          }, 30000);

          proc.on('close', (code) => {
            clearTimeout(timeout);
            if (code === 0) {
              resolve({
                success: true,
                output: stdout || 'Command completed successfully',
              });
            } else {
              resolve({
                success: false,
                output: stdout,
                error: stderr || `Command exited with code ${code}`,
              });
            }
          });

          proc.on('error', (err) => {
            clearTimeout(timeout);
            resolve({
              success: false,
              output: '',
              error: `Failed to execute command: ${err.message}`,
            });
          });
        });
      }

      default:
        return {
          success: false,
          output: '',
          error: `Unknown tool: ${name}`,
        };
    }
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Tool execution error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

// Format tool result for display
export function formatToolResult(result: ToolResult): string {
  if (result.success) {
    // Truncate long outputs
    const output = result.output.length > 1000
      ? result.output.slice(0, 1000) + '\n... (truncated)'
      : result.output;
    return output;
  } else {
    return `Error: ${result.error}`;
  }
}
