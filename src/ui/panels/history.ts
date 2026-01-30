// Conversation history panel
import blessed from 'blessed';
import { theme } from '../theme';
import { getStore } from '../../core/state';
import type { Session } from '../../core/types';

export interface HistoryPanel {
  box: blessed.Widgets.BoxElement;
  list: blessed.Widgets.ListElement;
  focus: () => void;
  refresh: () => void;
  onSelect: (callback: (session: Session) => void) => void;
}

export function createHistoryPanel(
  grid: any,
  row: number,
  col: number,
  rowSpan: number,
  colSpan: number
): HistoryPanel {
  // Main container
  const box = grid.set(row, col, rowSpan, colSpan, blessed.box, {
    label: ' 📜 History ',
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

  // Session list
  const list = blessed.list({
    parent: box,
    top: 0,
    left: 0,
    right: 0,
    bottom: 2,
    keys: true,
    vi: true,
    mouse: true,
    scrollbar: {
      ch: '█',
      track: { bg: 'gray' },
      style: { bg: theme.colors.primary },
    },
    style: {
      selected: {
        bg: theme.colors.primary,
        fg: 'black',
        bold: true,
      },
      item: {
        fg: theme.colors.text,
      },
    },
    tags: true,
  });

  // Help text at bottom
  const helpText = blessed.box({
    parent: box,
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    tags: true,
    content: '{gray-fg}n: new session{/gray-fg}\n{gray-fg}d: delete session{/gray-fg}',
  });

  let sessions: Session[] = [];
  let selectCallback: ((session: Session) => void) | null = null;

  // Format date for display
  function formatDate(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  }

  // Refresh session list
  function refresh() {
    const store = getStore();
    const state = store.getState();
    sessions = state.sessions;
    const currentId = state.currentSession?.id;

    if (sessions.length === 0) {
      list.setItems(['{gray-fg}No sessions yet{/gray-fg}', '{gray-fg}Press n to create one{/gray-fg}']);
    } else {
      const items = sessions.map((session) => {
        const isActive = session.id === currentId;
        const prefix = isActive ? '{cyan-fg}▶{/cyan-fg} ' : '  ';
        const color = isActive ? 'cyan' : 'white';
        const msgCount = session.messages.length;
        const timeAgo = formatDate(session.updatedAt);

        return `${prefix}{${color}-fg}${session.name}{/${color}-fg}\n  {gray-fg}${msgCount} msgs • ${timeAgo}{/gray-fg}`;
      });

      list.setItems(items);
    }

    list.screen.render();
  }

  // Handle selection
  list.on('select', (_item, index) => {
    if (sessions.length > 0 && sessions[index] && selectCallback) {
      selectCallback(sessions[index]);
    }
  });

  // Handle Enter
  list.key(['enter'], () => {
    const index = (list as any).selected;
    if (sessions.length > 0 && sessions[index] && selectCallback) {
      selectCallback(sessions[index]);
    }
  });

  // New session shortcut
  list.key(['n'], () => {
    const store = getStore();
    store.createSession();
    refresh();
  });

  // Delete session shortcut
  list.key(['d'], () => {
    const index = (list as any).selected;
    const sessionToDelete = sessions[index];
    if (sessions.length > 0 && sessionToDelete) {
      const store = getStore();
      const state = store.getState();
      const newSessions = state.sessions.filter((s) => s.id !== sessionToDelete.id);
      store.setState({ sessions: newSessions });

      // If deleted current session, create new one
      if (state.currentSession?.id === sessionToDelete.id) {
        if (newSessions.length > 0 && newSessions[0]) {
          store.switchSession(newSessions[0].id);
        } else {
          store.createSession();
        }
      }
      refresh();
    }
  });

  // Initial refresh
  setTimeout(refresh, 100);

  return {
    box,
    list,

    focus: () => {
      list.focus();
    },

    refresh,

    onSelect: (callback: (session: Session) => void) => {
      selectCallback = callback;
    },
  };
}
