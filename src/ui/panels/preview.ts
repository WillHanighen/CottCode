// Code preview panel
import blessed from 'blessed';
import { theme } from '../theme';
import { getStore } from '../../core/state';
import { getLanguage, getFilename } from '../../utils/files';

export interface PreviewPanel {
  box: blessed.Widgets.BoxElement;
  codeBox: blessed.Widgets.BoxElement;
  infoLine: blessed.Widgets.BoxElement;
  focus: () => void;
  setContent: (path: string, content: string) => void;
  clear: () => void;
}

export function createPreviewPanel(
  grid: any,
  row: number,
  col: number,
  rowSpan: number,
  colSpan: number
): PreviewPanel {
  // Main container
  const box = grid.set(row, col, rowSpan, colSpan, blessed.box, {
    label: ' 📝 Preview ',
    tags: true,
    border: {
      type: 'line',
      fg: theme.colors.primary,
    },
    style: {
      border: { fg: theme.colors.primary },
      label: { fg: theme.colors.primary, bold: true },
    },
  });

  // Info line at top
  const infoLine = blessed.box({
    parent: box,
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    tags: true,
    content: '{gray-fg}No file selected{/gray-fg}',
  });

  // Code content area
  const codeBox = blessed.box({
    parent: box,
    top: 1,
    left: 0,
    right: 0,
    bottom: 1,
    scrollable: true,
    alwaysScroll: true,
    scrollbar: {
      ch: '█',
      track: { bg: 'gray' },
      style: { bg: theme.colors.primary },
    },
    mouse: true,
    keys: true,
    vi: true,
    tags: true,
    content: '{gray-fg}Select a file to preview its contents{/gray-fg}\n\n{gray-fg}Or use @filename in chat to include as context{/gray-fg}',
  });

  // Help line at bottom
  const helpLine = blessed.box({
    parent: box,
    bottom: 0,
    left: 0,
    right: 0,
    height: 1,
    tags: true,
    content: '{gray-fg}j/k: scroll • @: add to context{/gray-fg}',
  });

  let currentPath: string | null = null;

  // Simple syntax highlighting (basic)
  function highlightCode(code: string, language: string): string {
    // Basic keyword highlighting for common languages
    const keywords: Record<string, string[]> = {
      typescript: ['const', 'let', 'var', 'function', 'class', 'interface', 'type', 'import', 'export', 'from', 'return', 'if', 'else', 'for', 'while', 'async', 'await', 'new', 'this', 'extends', 'implements'],
      javascript: ['const', 'let', 'var', 'function', 'class', 'import', 'export', 'from', 'return', 'if', 'else', 'for', 'while', 'async', 'await', 'new', 'this', 'extends'],
      python: ['def', 'class', 'import', 'from', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'with', 'as', 'lambda', 'yield', 'async', 'await'],
      rust: ['fn', 'let', 'mut', 'const', 'struct', 'enum', 'impl', 'trait', 'pub', 'use', 'mod', 'if', 'else', 'match', 'for', 'while', 'loop', 'return', 'async', 'await'],
      go: ['func', 'var', 'const', 'type', 'struct', 'interface', 'package', 'import', 'return', 'if', 'else', 'for', 'range', 'switch', 'case', 'defer', 'go', 'chan'],
    };

    const langKeywords = keywords[language] || keywords.typescript || [];

    // Add line numbers and basic highlighting
    const lines = code.split('\n');
    const maxLineNum = lines.length.toString().length;

    return lines
      .map((line, i) => {
        const lineNum = (i + 1).toString().padStart(maxLineNum, ' ');
        let highlighted = line;

        // Highlight strings
        highlighted = highlighted.replace(
          /(["'`])(?:(?!\1)[^\\]|\\.)*\1/g,
          '{green-fg}$&{/green-fg}'
        );

        // Highlight comments
        highlighted = highlighted.replace(
          /(\/\/.*$|#.*$)/g,
          '{gray-fg}$&{/gray-fg}'
        );

        // Highlight keywords (simple word boundary)
        for (const kw of langKeywords) {
          const regex = new RegExp(`\\b${kw}\\b`, 'g');
          highlighted = highlighted.replace(regex, `{magenta-fg}${kw}{/magenta-fg}`);
        }

        // Highlight numbers
        highlighted = highlighted.replace(
          /\b(\d+)\b/g,
          '{yellow-fg}$1{/yellow-fg}'
        );

        return `{gray-fg}${lineNum}│{/gray-fg} ${highlighted}`;
      })
      .join('\n');
  }

  return {
    box,
    codeBox,
    infoLine,

    focus: () => {
      codeBox.focus();
    },

    setContent: (path: string, content: string) => {
      currentPath = path;
      const filename = getFilename(path);
      const language = getLanguage(path);
      const lines = content.split('\n').length;
      const size = content.length;

      // Update info line
      infoLine.setContent(
        `{cyan-fg}${filename}{/cyan-fg} {gray-fg}• ${language} • ${lines} lines • ${size} bytes{/gray-fg}`
      );

      // Set highlighted code
      const highlighted = highlightCode(content, language);
      codeBox.setContent(highlighted);
      codeBox.setScrollPerc(0);
      codeBox.screen.render();

      // Update store
      const store = getStore();
      store.selectFile(path, content);
    },

    clear: () => {
      currentPath = null;
      infoLine.setContent('{gray-fg}No file selected{/gray-fg}');
      codeBox.setContent('{gray-fg}Select a file to preview its contents{/gray-fg}');
      codeBox.screen.render();

      const store = getStore();
      store.selectFile(null, null);
    },
  };
}
