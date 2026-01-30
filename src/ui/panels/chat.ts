// Chat panel - messages and input
import blessed from 'blessed';
import { theme, formatMessage, formatToolCall } from '../theme';
import { getStore } from '../../core/state';
import type { Message } from '../../core/types';

export interface ChatPanel {
  box: blessed.Widgets.BoxElement;
  messageList: blessed.Widgets.BoxElement;
  inputBox: blessed.Widgets.TextareaElement;
  statusLine: blessed.Widgets.BoxElement;
  focus: () => void;
  addMessage: (message: Message) => void;
  updateStreaming: (content: string) => void;
  clearMessages: () => void;
  setStatus: (status: string) => void;
  onSubmit: (callback: (input: string) => void) => void;
}

export function createChatPanel(
  grid: any,
  row: number,
  col: number,
  rowSpan: number,
  colSpan: number
): ChatPanel {
  // Main container
  const box = grid.set(row, col, rowSpan, colSpan, blessed.box, {
    label: ' 💬 Chat ',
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

  // Message list (scrollable)
  const messageList = blessed.box({
    parent: box,
    top: 0,
    left: 0,
    right: 0,
    bottom: 4,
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
    content: '{gray-fg}Welcome to CottCode! Type a message to start chatting with AI.{/gray-fg}\n\n{gray-fg}Tips:{/gray-fg}\n  • Use @filename to include file contents as context\n  • Press Tab to switch between panels\n  • Press Ctrl+C to exit\n  • Type /help for commands',
  });

  // Status line
  const statusLine = blessed.box({
    parent: box,
    bottom: 3,
    left: 0,
    right: 0,
    height: 1,
    tags: true,
    content: '{gray-fg}Ready{/gray-fg}',
  });

  // Input box - disable mouse to prevent escape sequences appearing as text
  const inputBox = blessed.textarea({
    parent: box,
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    border: {
      type: 'line',
    },
    style: {
      fg: theme.colors.text,
      border: { fg: theme.colors.muted },
    },
    inputOnFocus: true,
    mouse: false,  // Disable mouse to prevent escape sequence input
    keys: true,
  } as any);

  // Store submit callback
  let submitCallback: ((input: string) => void) | null = null;

  // Input history for up/down arrow navigation
  const inputHistory: string[] = [];
  let historyIndex = -1;
  let currentInput = ''; // Store current input when navigating history

  // Handle submit on Enter
  inputBox.key(['enter'], () => {
    const value = inputBox.getValue().trim();
    if (value && submitCallback) {
      // Add to history (avoid duplicates of last entry)
      if (inputHistory.length === 0 || inputHistory[inputHistory.length - 1] !== value) {
        inputHistory.push(value);
      }
      // Reset history navigation
      historyIndex = -1;
      currentInput = '';
      
      inputBox.clearValue();
      inputBox.screen?.render();
      submitCallback(value);
    }
  });

  // Navigate history with up arrow
  inputBox.key(['up'], () => {
    if (inputHistory.length === 0) return;
    
    // If starting navigation, save current input
    if (historyIndex === -1) {
      currentInput = inputBox.getValue();
      historyIndex = inputHistory.length;
    }
    
    // Move back in history
    if (historyIndex > 0) {
      historyIndex--;
      inputBox.setValue(inputHistory[historyIndex] || '');
      inputBox.screen?.render();
    }
  });

  // Navigate history with down arrow
  inputBox.key(['down'], () => {
    if (historyIndex === -1) return;
    
    historyIndex++;
    
    if (historyIndex >= inputHistory.length) {
      // Restore current input
      historyIndex = -1;
      inputBox.setValue(currentInput);
    } else {
      inputBox.setValue(inputHistory[historyIndex] || '');
    }
    inputBox.screen?.render();
  });

  // Select all with Ctrl+A
  inputBox.key(['C-a'], () => {
    // In blessed textarea, we can't truly "select" text visually,
    // but we can provide a way to clear and show the content
    // For practical purposes, we'll just move cursor to end
    const value = inputBox.getValue();
    // A workaround: clear and re-set to simulate selection behavior
    // Users can then just start typing to replace
    inputBox.setValue(value);
    inputBox.screen?.render();
  });

  // Message rendering
  let messages: Message[] = [];
  let streamingContent = '';

  function renderMessages() {
    let content = '';

    for (const msg of messages) {
      content += formatMessage(msg.role, msg.content) + '\n\n';

      // Render tool calls if present
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        for (const tool of msg.toolCalls) {
          content += formatToolCall(tool.name, tool.arguments) + '\n';
          if (tool.result) {
            content += `{gray-fg}Result: ${tool.result.slice(0, 200)}${tool.result.length > 200 ? '...' : ''}{/gray-fg}\n`;
          }
          content += '\n';
        }
      }
    }

    // Add streaming content if present
    if (streamingContent) {
      content += `{cyan-fg}AI:{/cyan-fg} ${streamingContent}{gray-fg}▊{/gray-fg}`;
    }

    messageList.setContent(content);
    messageList.setScrollPerc(100); // Scroll to bottom
    messageList.screen.render();
  }

  return {
    box,
    messageList,
    inputBox,
    statusLine,

    focus: () => {
      inputBox.focus();
    },

    addMessage: (message: Message) => {
      messages.push(message);
      streamingContent = '';
      renderMessages();
    },

    updateStreaming: (content: string) => {
      streamingContent = content;
      renderMessages();
    },

    clearMessages: () => {
      messages = [];
      streamingContent = '';
      messageList.setContent('{gray-fg}Chat cleared. Start a new conversation!{/gray-fg}');
      messageList.screen.render();
    },

    setStatus: (status: string) => {
      statusLine.setContent(`{gray-fg}${status}{/gray-fg}`);
      statusLine.screen.render();
    },

    onSubmit: (callback: (input: string) => void) => {
      submitCallback = callback;
    },
  };
}
