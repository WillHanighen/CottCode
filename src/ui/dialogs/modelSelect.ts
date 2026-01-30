// Model selection dialog - popup within the TUI
import blessed from 'blessed';
import { theme } from '../theme';
import { models, type ModelEntry } from '../../setup';
import { loadConfig, saveConfig } from '../../core/config';

export interface ModelSelectDialog {
  show: () => void;
  hide: () => void;
  onSelect: (callback: (model: string) => void) => void;
}

export function createModelSelectDialog(screen: blessed.Widgets.Screen): ModelSelectDialog {
  let selectCallback: ((model: string) => void) | null = null;
  let isVisible = false;

  // Modal overlay
  const overlay = blessed.box({
    parent: screen,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    style: {
      bg: 'black',
    },
    hidden: true,
    clickable: true,
  });

  // Dialog box - make it larger
  const dialog = blessed.box({
    parent: overlay,
    top: 'center',
    left: 'center',
    width: '90%',
    height: '90%',
    border: {
      type: 'line',
    },
    style: {
      border: { fg: theme.colors.primary },
      bg: 'black',
    },
    label: ' 🤖 Select AI Model ',
    tags: true,
  });

  // Current model info
  const infoBox = blessed.box({
    parent: dialog,
    top: 0,
    left: 1,
    right: 1,
    height: 2,
    content: '',
    tags: true,
    style: {
      bg: 'black',
    },
  });

  // Instructions
  const helpBox = blessed.box({
    parent: dialog,
    top: 2,
    left: 1,
    right: 1,
    height: 1,
    content: '{gray-fg}[↑↓] Navigate  [Enter] Select  [Esc] Cancel  [/] Filter  [q] Quit{/gray-fg}',
    tags: true,
    style: {
      bg: 'black',
    },
  });

  // Model list - main area
  const list = blessed.list({
    parent: dialog,
    top: 4,
    left: 1,
    right: 1,
    bottom: 1,
    keys: true,
    vi: true,
    mouse: true,
    scrollable: true,
    alwaysScroll: true,
    scrollbar: {
      ch: '▐',
      track: { bg: 'black' },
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
      bg: 'black',
    },
    tags: true,
  });

  // Filter input (hidden until activated)
  const filterBox = blessed.textbox({
    parent: dialog,
    bottom: 0,
    left: 1,
    right: 1,
    height: 1,
    style: {
      fg: 'yellow',
      bg: 'black',
    },
    hidden: true,
  } as any);

  // Track which items are sections (not selectable)
  let displayItems: Array<{ entry: ModelEntry; displayIndex: number }> = [];
  let filterMode = false;
  let currentFilter = '';

  // Populate list
  function updateList(filter: string = '') {
    const config = loadConfig();
    const filterLower = filter.toLowerCase();
    currentFilter = filter;
    
    displayItems = [];
    const items: string[] = [];
    
    let pendingSection: ModelEntry | null = null;
    let lastSectionAdded = false;
    
    for (const entry of models) {
      if (entry.isSection) {
        pendingSection = entry;
        lastSectionAdded = false;
        continue;
      }
      
      // Check if model matches filter
      const matchesFilter = !filter || 
        entry.label.toLowerCase().includes(filterLower) || 
        entry.value.toLowerCase().includes(filterLower);
      
      if (matchesFilter) {
        // Add pending section header if we have one
        if (pendingSection && !lastSectionAdded) {
          displayItems.push({ entry: pendingSection, displayIndex: items.length });
          items.push(`{yellow-fg}${pendingSection.label}{/yellow-fg}`);
          lastSectionAdded = true;
          pendingSection = null;
        }
        
        // Add the model
        const isCurrentModel = entry.value === config.defaultModel;
        const prefix = isCurrentModel ? '{green-fg}✓{/green-fg} ' : '  ';
        displayItems.push({ entry, displayIndex: items.length });
        items.push(`${prefix}${entry.label}`);
      }
    }
    
    list.setItems(items);
    
    // Try to select current model (skip sections)
    let targetIndex = 0;
    const currentModelItem = displayItems.find(
      item => !item.entry.isSection && item.entry.value === config.defaultModel
    );
    if (currentModelItem) {
      targetIndex = currentModelItem.displayIndex;
    } else {
      // Select first non-section item
      const firstModel = displayItems.find(item => !item.entry.isSection);
      if (firstModel) {
        targetIndex = firstModel.displayIndex;
      }
    }
    
    list.select(targetIndex);
    screen.render();
  }

  // Get the actual model at the current selection index
  function getSelectedModel(): ModelEntry | null {
    const index = (list as any).selected || 0;
    const item = displayItems.find(d => d.displayIndex === index);
    if (item && !item.entry.isSection && item.entry.value) {
      return item.entry;
    }
    return null;
  }

  // Handle selection
  function handleSelection() {
    const model = getSelectedModel();
    if (model && selectCallback) {
      saveConfig({ defaultModel: model.value });
      selectCallback(model.value);
      hide();
    }
  }

  // Find next/previous non-section item
  function findNextSelectableIndex(fromIndex: number, direction: 1 | -1): number {
    let index = fromIndex + direction;
    while (index >= 0 && index < displayItems.length) {
      const item = displayItems.find(d => d.displayIndex === index);
      if (item && !item.entry.isSection) {
        return index;
      }
      index += direction;
    }
    return fromIndex; // Stay at current if no valid target
  }

  // Set up key handlers on the list
  list.key(['enter'], () => {
    handleSelection();
  });

  list.key(['escape'], () => {
    if (filterMode) {
      exitFilterMode();
    } else {
      hide();
    }
  });

  list.key(['q'], () => {
    hide();
  });

  list.key(['/'], () => {
    enterFilterMode();
  });

  // After each move, check if we landed on a section and skip
  list.on('select item', () => {
    const index = (list as any).selected || 0;
    const item = displayItems.find(d => d.displayIndex === index);
    if (item?.entry.isSection) {
      // Skip to next valid item
      const nextIndex = findNextSelectableIndex(index, 1);
      if (nextIndex !== index) {
        list.select(nextIndex);
        screen.render();
      }
    }
  });

  // Filter mode functions
  function enterFilterMode() {
    filterMode = true;
    filterBox.show();
    filterBox.setValue(currentFilter);
    filterBox.focus();
    helpBox.setContent('{yellow-fg}Type to filter, Enter to apply, Esc to cancel{/yellow-fg}');
    screen.render();
    filterBox.readInput(() => {});
  }

  function exitFilterMode() {
    filterMode = false;
    filterBox.hide();
    filterBox.setValue('');
    helpBox.setContent('{gray-fg}[↑↓] Navigate  [Enter] Select  [Esc] Cancel  [/] Filter  [q] Quit{/gray-fg}');
    list.focus();
    screen.render();
  }

  filterBox.on('submit', (value) => {
    updateList(value || '');
    exitFilterMode();
  });

  filterBox.key(['escape'], () => {
    exitFilterMode();
    updateList(''); // Clear filter on escape
  });

  // Click on overlay background to close
  overlay.on('click', () => {
    hide();
  });

  // Prevent clicks on dialog from closing
  dialog.on('click', () => {
    // Do nothing - stop propagation
  });

  function show() {
    if (isVisible) return;
    isVisible = true;
    
    // Refresh current model
    const currentConfig = loadConfig();
    infoBox.setContent(
      `{cyan-fg}Current:{/cyan-fg} ${currentConfig.defaultModel}`
    );
    
    currentFilter = '';
    filterMode = false;
    filterBox.hide();
    filterBox.setValue('');
    helpBox.setContent('{gray-fg}[↑↓] Navigate  [Enter] Select  [Esc] Cancel  [/] Filter  [q] Quit{/gray-fg}');
    
    updateList('');
    overlay.show();
    overlay.setFront();
    list.focus();
    screen.render();
  }

  function hide() {
    if (!isVisible) return;
    isVisible = false;
    filterMode = false;
    filterBox.hide();
    overlay.hide();
    screen.render();
  }

  return {
    show,
    hide,
    onSelect: (callback) => {
      selectCallback = callback;
    },
  };
}
