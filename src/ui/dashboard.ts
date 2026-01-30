// Main dashboard layout using blessed-contrib
import blessed from 'blessed';
import contrib from 'blessed-contrib';
import { theme, boxStyles } from './theme';
import { createChatPanel } from './panels/chat';
import { createFilesPanel } from './panels/files';
import { createHistoryPanel } from './panels/history';
import { createPreviewPanel } from './panels/preview';
import { getStore } from '../core/state';
import type { PanelId } from '../core/types';

export interface Dashboard {
  screen: blessed.Widgets.Screen;
  grid: any;
  panels: {
    chat: ReturnType<typeof createChatPanel>;
    files: ReturnType<typeof createFilesPanel>;
    history: ReturnType<typeof createHistoryPanel>;
    preview: ReturnType<typeof createPreviewPanel>;
  };
  focusPanel: (panelId: PanelId) => void;
  render: () => void;
  destroy: () => void;
}

export function createDashboard(): Dashboard {
  // Create the main screen
  const screen = blessed.screen({
    smartCSR: true,
    title: 'CottCode - AI Coding Assistant',
    cursor: {
      artificial: true,
      shape: 'line',
      blink: true,
      color: theme.colors.primary,
    },
    fullUnicode: true,
    dockBorders: true,
    mouse: true,  // Enable mouse at screen level to properly capture mouse events
    sendFocus: true,  // Track focus events
  });

  // Create a grid layout (12x12)
  const grid = new contrib.grid({
    rows: 12,
    cols: 12,
    screen: screen,
  });

  // Create panels according to the layout:
  // ┌─────────────────────────────────────┬──────────────────────┐
  // │           Chat Panel                │   Conversation       │
  // │         (messages + input)          │   History            │
  // ├─────────────────────────────────────┼──────────────────────┤
  // │        Code Preview                 │   File Browser       │
  // └─────────────────────────────────────┴──────────────────────┘

  // Chat panel (top-left, larger) - rows 0-6, cols 0-8
  const chatPanel = createChatPanel(grid, 0, 0, 7, 9);

  // History panel (top-right) - rows 0-6, cols 8-12
  const historyPanel = createHistoryPanel(grid, 0, 9, 7, 3);

  // Preview panel (bottom-left) - rows 6-12, cols 0-8
  const previewPanel = createPreviewPanel(grid, 7, 0, 5, 9);

  // Files panel (bottom-right) - rows 6-12, cols 8-12
  const filesPanel = createFilesPanel(grid, 7, 9, 5, 3);

  const panels = {
    chat: chatPanel,
    files: filesPanel,
    history: historyPanel,
    preview: previewPanel,
  };

  // Focus management
  const panelOrder: PanelId[] = ['chat', 'files', 'history', 'preview'];
  let currentFocusIndex = 0;

  function focusPanel(panelId: PanelId) {
    const store = getStore();
    store.setFocusedPanel(panelId);

    // Update focus index
    currentFocusIndex = panelOrder.indexOf(panelId);

    // Reset all panel borders
    for (const [id, panel] of Object.entries(panels)) {
      if (panel.box) {
        panel.box.style.border = id === panelId ? boxStyles.focused.border : boxStyles.default.border;
      }
    }

    // Focus the panel's focusable element
    panels[panelId].focus?.();
    screen.render();
  }

  // Cycle focus with Tab
  function cycleFocus(reverse: boolean = false) {
    if (reverse) {
      currentFocusIndex = (currentFocusIndex - 1 + panelOrder.length) % panelOrder.length;
    } else {
      currentFocusIndex = (currentFocusIndex + 1) % panelOrder.length;
    }
    const panel = panelOrder[currentFocusIndex];
    if (panel) {
      focusPanel(panel);
    }
  }

  // Global key bindings
  screen.key(['tab'], () => cycleFocus(false));
  screen.key(['S-tab'], () => cycleFocus(true));
  screen.key(['C-c'], () => {
    screen.destroy();
    process.exit(0);
  });
  screen.key(['escape'], () => {
    focusPanel('chat');
  });

  // Number keys for quick panel focus
  screen.key(['1'], () => focusPanel('chat'));
  screen.key(['2'], () => focusPanel('files'));
  screen.key(['3'], () => focusPanel('history'));
  screen.key(['4'], () => focusPanel('preview'));

  // Initial focus
  focusPanel('chat');

  return {
    screen,
    grid,
    panels,
    focusPanel,
    render: () => screen.render(),
    destroy: () => screen.destroy(),
  };
}
