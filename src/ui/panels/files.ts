// File browser panel
import blessed from 'blessed';
import { theme } from '../theme';
import { listDirectory, getParentDirectory } from '../../utils/files';
import { getStore } from '../../core/state';
import type { FileEntry } from '../../core/types';

export interface FilesPanel {
  box: blessed.Widgets.BoxElement;
  list: blessed.Widgets.ListElement;
  pathLabel: blessed.Widgets.BoxElement;
  focus: () => void;
  refresh: () => void;
  onSelect: (callback: (entry: FileEntry) => void) => void;
}

export function createFilesPanel(
  grid: any,
  row: number,
  col: number,
  rowSpan: number,
  colSpan: number
): FilesPanel {
  // Main container
  const box = grid.set(row, col, rowSpan, colSpan, blessed.box, {
    label: ' 📁 Files ',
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

  // Path label at top
  const pathLabel = blessed.box({
    parent: box,
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    tags: true,
    content: '',
  });

  // File list
  const list = blessed.list({
    parent: box,
    top: 1,
    left: 0,
    right: 0,
    bottom: 0,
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

  let currentEntries: FileEntry[] = [];
  let selectCallback: ((entry: FileEntry) => void) | null = null;

  // Refresh file list
  function refresh() {
    const store = getStore();
    const dir = store.getState().currentDirectory;

    // Update path label (truncate if needed)
    const maxLen = box.width as number - 4;
    let displayPath = dir;
    if (displayPath.length > maxLen) {
      displayPath = '...' + displayPath.slice(-maxLen + 3);
    }
    pathLabel.setContent(`{gray-fg}${displayPath}{/gray-fg}`);

    // Get entries
    const entries = listDirectory(dir);

    // Add parent directory option if not at root
    currentEntries = [];
    if (dir !== '/') {
      currentEntries.push({
        name: '..',
        path: getParentDirectory(dir),
        isDirectory: true,
      });
    }
    currentEntries.push(...entries);

    // Format list items
    const items = currentEntries.map((entry) => {
      const icon = entry.isDirectory ? '📁' : '📄';
      const color = entry.isDirectory ? theme.files.directory : theme.files.file;
      return `{${color}-fg}${icon} ${entry.name}{/${color}-fg}`;
    });

    list.setItems(items);
    list.screen.render();
  }

  // Handle selection
  list.on('select', (_item, index) => {
    const entry = currentEntries[index];
    if (!entry) return;

    const store = getStore();

    if (entry.isDirectory) {
      // Navigate into directory
      store.setCurrentDirectory(entry.path);
      refresh();
    } else {
      // Select file
      if (selectCallback) {
        selectCallback(entry);
      }
    }
  });

  // Handle Enter key
  list.key(['enter'], () => {
    const index = (list as any).selected;
    const entry = currentEntries[index];
    if (!entry) return;

    const store = getStore();

    if (entry.isDirectory) {
      store.setCurrentDirectory(entry.path);
      refresh();
    } else if (selectCallback) {
      selectCallback(entry);
    }
  });

  // Navigate up with backspace
  list.key(['backspace'], () => {
    const store = getStore();
    const dir = store.getState().currentDirectory;
    if (dir !== '/') {
      store.setCurrentDirectory(getParentDirectory(dir));
      refresh();
    }
  });

  // Initial refresh
  setTimeout(refresh, 100);

  return {
    box,
    list,
    pathLabel,

    focus: () => {
      list.focus();
    },

    refresh,

    onSelect: (callback: (entry: FileEntry) => void) => {
      selectCallback = callback;
    },
  };
}
