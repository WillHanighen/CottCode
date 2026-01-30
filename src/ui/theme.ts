// btop-style theme colors and styling
export const theme = {
  // Primary colors (btop-inspired)
  colors: {
    primary: 'cyan',
    secondary: 'blue',
    accent: 'magenta',
    success: 'green',
    warning: 'yellow',
    error: 'red',
    muted: 'gray',
    text: 'white',
    background: 'black',
  },

  // Border styles
  border: {
    type: 'line' as const,
    fg: 'cyan',
    bg: 'black',
  },

  // Panel label styling
  label: {
    fg: 'cyan',
    bold: true,
  },

  // Scrollbar styling
  scrollbar: {
    ch: '█',
    track: {
      bg: 'gray',
    },
    style: {
      bg: 'cyan',
    },
  },

  // Focus styles
  focus: {
    border: {
      fg: 'magenta',
    },
  },

  // Chat message colors
  chat: {
    user: 'green',
    assistant: 'cyan',
    system: 'yellow',
    tool: 'magenta',
    error: 'red',
  },

  // File browser colors
  files: {
    directory: 'blue',
    file: 'white',
    selected: 'cyan',
    executable: 'green',
  },

  // History panel colors
  history: {
    active: 'cyan',
    inactive: 'gray',
  },

  // Code preview colors
  code: {
    lineNumber: 'gray',
    text: 'white',
    keyword: 'magenta',
    string: 'green',
    comment: 'gray',
  },
};

// Box style presets
export const boxStyles = {
  default: {
    border: theme.border,
    style: {
      border: theme.border,
      label: theme.label,
    },
    scrollbar: theme.scrollbar,
  },

  focused: {
    border: {
      ...theme.border,
      fg: 'magenta',
    },
    style: {
      border: {
        ...theme.border,
        fg: 'magenta',
      },
      label: {
        ...theme.label,
        fg: 'magenta',
      },
    },
  },
};

// Format text with theme colors
export function formatMessage(role: 'user' | 'assistant' | 'system' | 'tool', text: string): string {
  const color = theme.chat[role];
  const prefix = {
    user: '{green-fg}You:{/green-fg}',
    assistant: '{cyan-fg}AI:{/cyan-fg}',
    system: '{yellow-fg}System:{/yellow-fg}',
    tool: '{magenta-fg}Tool:{/magenta-fg}',
  }[role];

  return `${prefix} ${text}`;
}

// Format tool call display
export function formatToolCall(name: string, args: Record<string, unknown>): string {
  const argsStr = JSON.stringify(args, null, 2)
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');
  return `{magenta-fg}┌─ Tool: ${name}{/magenta-fg}\n${argsStr}\n{magenta-fg}└─────────{/magenta-fg}`;
}

// Format file path with icon
export function formatFilePath(path: string, isDir: boolean): string {
  const icon = isDir ? '📁' : '📄';
  const color = isDir ? theme.files.directory : theme.files.file;
  return `{${color}-fg}${icon} ${path}{/${color}-fg}`;
}
