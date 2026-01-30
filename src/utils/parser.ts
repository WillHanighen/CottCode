// Parse @file references and other special syntax in user input
import { readFile, fileExists, resolvePath, getLanguage } from './files';
import type { FileContext } from '../core/types';

// Parse @file references from input text
export function parseFileReferences(
  input: string,
  workingDir: string
): { cleanInput: string; contexts: FileContext[] } {
  const contexts: FileContext[] = [];
  const filePattern = /@([\w./-]+)/g;

  let cleanInput = input;
  let match: RegExpExecArray | null;

  while ((match = filePattern.exec(input)) !== null) {
    const refPath = match[1];
    if (!refPath) continue;
    
    const fullPath = resolvePath(workingDir, refPath);

    if (fileExists(fullPath)) {
      const content = readFile(fullPath);
      if (content !== null) {
        contexts.push({
          path: fullPath,
          content,
          language: getLanguage(fullPath),
        });
        // Remove the @file reference from clean input
        cleanInput = cleanInput.replace(match[0], `[${refPath}]`);
      }
    }
  }

  return { cleanInput: cleanInput.trim(), contexts };
}

// Format file contexts for system prompt
export function formatFileContexts(contexts: FileContext[]): string {
  if (contexts.length === 0) return '';

  let formatted = '\n\n<file_context>\n';
  for (const ctx of contexts) {
    formatted += `\n<file path="${ctx.path}" language="${ctx.language || 'text'}">\n`;
    formatted += ctx.content;
    formatted += '\n</file>\n';
  }
  formatted += '</file_context>';

  return formatted;
}

// Parse slash commands from input
export function parseSlashCommand(
  input: string
): { command: string | null; args: string[] } {
  if (!input.startsWith('/')) {
    return { command: null, args: [] };
  }

  const parts = input.slice(1).split(/\s+/);
  const command = parts[0]?.toLowerCase() || null;
  const args = parts.slice(1);

  return { command, args };
}

// Available slash commands
export const slashCommands = {
  help: 'Show available commands',
  clear: 'Clear chat history',
  new: 'Start a new session',
  sessions: 'List all sessions',
  switch: 'Switch to a session (by ID)',
  model: 'Change AI model',
  exit: 'Exit the application',
  cd: 'Change directory',
  ls: 'List files in current directory',
  mkdir: 'Create a new directory',
};

// Parse code blocks from AI response
export function parseCodeBlocks(
  text: string
): Array<{ language: string; code: string; filename?: string }> {
  const blocks: Array<{ language: string; code: string; filename?: string }> = [];
  const codeBlockPattern = /```(\w+)?(?::([^\n]+))?\n([\s\S]*?)```/g;

  let match: RegExpExecArray | null;
  while ((match = codeBlockPattern.exec(text)) !== null) {
    const code = match[3];
    if (code !== undefined) {
      blocks.push({
        language: match[1] || 'text',
        filename: match[2],
        code: code.trim(),
      });
    }
  }

  return blocks;
}

// Strip ANSI codes from text
export function stripAnsi(text: string): string {
  return text.replace(
    /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g,
    ''
  );
}

// Truncate text with ellipsis
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

// Word wrap text to fit width
export function wordWrap(text: string, width: number): string {
  const lines: string[] = [];
  const paragraphs = text.split('\n');

  for (const paragraph of paragraphs) {
    if (!paragraph || paragraph.length <= width) {
      lines.push(paragraph || '');
      continue;
    }

    let currentLine = '';
    const words = paragraph.split(' ');

    for (const word of words) {
      if (currentLine.length + word.length + 1 <= width) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  return lines.join('\n');
}
