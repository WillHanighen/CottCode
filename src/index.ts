#!/usr/bin/env bun
// CottCode - AI Coding TUI Assistant
// Main entry point

import { ensureSetup, runSetup } from './setup';
import { createDashboard } from './ui/dashboard';
import { createModelSelectDialog } from './ui/dialogs/modelSelect';
import { initializeStore, getStore } from './core/state';
import { initializeOpenRouter } from './core/openrouter';
import { loadConfig, saveConfig } from './core/config';
import { runAgentLoop } from './agent/loop';
import { parseSlashCommand, slashCommands } from './utils/parser';
import { readFile, listDirectory, makeDirectory } from './utils/files';
import type { ToolCall } from './core/types';

async function main() {
  // Ensure setup is complete
  const setupOk = await ensureSetup();
  if (!setupOk) {
    process.exit(1);
  }

  // Initialize state store with current directory
  const workingDir = process.cwd();
  const store = initializeStore(workingDir);

  // Initialize OpenRouter client
  try {
    initializeOpenRouter();
  } catch (error) {
    console.error('Failed to initialize OpenRouter:', error);
    console.log('Run setup again with: cottcode --setup');
    process.exit(1);
  }

  // Create a default session
  store.createSession('New Chat');

  // Create the dashboard
  const dashboard = createDashboard();
  const { panels, screen, focusPanel } = dashboard;

  // Create model selection dialog
  const modelDialog = createModelSelectDialog(screen);
  modelDialog.onSelect((model) => {
    panels.chat.addMessage({
      id: crypto.randomUUID(),
      role: 'system',
      content: `Model changed to: ${model}`,
      timestamp: new Date(),
    });
    focusPanel('chat');
  });

  // Handle file selection in file browser
  panels.files.onSelect((entry) => {
    const content = readFile(entry.path);
    if (content !== null) {
      panels.preview.setContent(entry.path, content);
      focusPanel('preview');
    }
  });

  // Handle session selection in history
  panels.history.onSelect((session) => {
    store.switchSession(session.id);
    // Reload messages in chat panel
    const state = store.getState();
    panels.chat.clearMessages();
    for (const msg of state.messages) {
      panels.chat.addMessage(msg);
    }
    panels.history.refresh();
    focusPanel('chat');
  });

  // Handle slash commands
  function handleSlashCommand(input: string): boolean {
    const { command, args } = parseSlashCommand(input);
    if (!command) return false;

    switch (command) {
      case 'help':
        const helpText = Object.entries(slashCommands)
          .map(([cmd, desc]) => `  /${cmd} - ${desc}`)
          .join('\n');
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: `Available commands:\n${helpText}`,
          timestamp: new Date(),
        });
        return true;

      case 'clear':
        panels.chat.clearMessages();
        store.setState({ messages: [] });
        return true;

      case 'new':
        store.createSession(args[0] || undefined);
        panels.chat.clearMessages();
        panels.history.refresh();
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: 'Started a new session.',
          timestamp: new Date(),
        });
        return true;

      case 'sessions':
        const sessions = store.getState().sessions;
        const sessionList = sessions
          .map((s, i) => `  ${i + 1}. ${s.name} (${s.messages.length} messages)`)
          .join('\n');
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: `Sessions:\n${sessionList || '  No sessions yet'}`,
          timestamp: new Date(),
        });
        return true;

      case 'switch':
        if (args[0]) {
          const sessions = store.getState().sessions;
          const index = parseInt(args[0], 10) - 1;
          const targetSession = sessions[index];
          if (index >= 0 && index < sessions.length && targetSession) {
            store.switchSession(targetSession.id);
            panels.chat.clearMessages();
            for (const msg of store.getState().messages) {
              panels.chat.addMessage(msg);
            }
            panels.history.refresh();
          }
        }
        return true;

      case 'cd':
        if (args[0]) {
          const newDir = args[0].startsWith('/')
            ? args[0]
            : `${store.getState().currentDirectory}/${args[0]}`;
          store.setCurrentDirectory(newDir);
          panels.files.refresh();
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Changed directory to: ${newDir}`,
            timestamp: new Date(),
          });
        } else {
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Current directory: ${store.getState().currentDirectory}\nUsage: /cd <path>`,
            timestamp: new Date(),
          });
        }
        return true;

      case 'ls': {
        const lsPath = args[0] 
          ? (args[0].startsWith('/') ? args[0] : `${store.getState().currentDirectory}/${args[0]}`)
          : store.getState().currentDirectory;
        const entries = listDirectory(lsPath);
        if (entries.length === 0) {
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Directory is empty or does not exist: ${lsPath}`,
            timestamp: new Date(),
          });
        } else {
          const fileList = entries
            .map((e) => `  ${e.isDirectory ? '📁' : '📄'} ${e.name}`)
            .join('\n');
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Contents of ${lsPath}:\n${fileList}`,
            timestamp: new Date(),
          });
        }
        return true;
      }

      case 'mkdir': {
        if (!args[0]) {
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: 'Usage: /mkdir <directory-name>',
            timestamp: new Date(),
          });
          return true;
        }
        const dirPath = args[0].startsWith('/')
          ? args[0]
          : `${store.getState().currentDirectory}/${args[0]}`;
        const result = makeDirectory(dirPath);
        if (result.success) {
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Created directory: ${dirPath}`,
            timestamp: new Date(),
          });
          panels.files.refresh();
        } else {
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Failed to create directory: ${result.error}`,
            timestamp: new Date(),
          });
        }
        return true;
      }

      case 'model': {
        if (args[0]) {
          // Direct model set via argument
          const modelId = args.join(' ');
          saveConfig({ defaultModel: modelId });
          panels.chat.addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `Model changed to: ${modelId}`,
            timestamp: new Date(),
          });
        } else {
          // Show interactive model selection dialog
          modelDialog.show();
        }
        return true;
      }

      case 'exit':
        dashboard.destroy();
        process.exit(0);

      case 'setup':
        // Run setup flow
        dashboard.destroy();
        runSetup().then(() => {
          console.log('Please restart CottCode to apply changes.');
          process.exit(0);
        });
        return true;

      default:
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: `Unknown command: /${command}. Type /help for available commands.`,
          timestamp: new Date(),
        });
        return true;
    }
  }

  // Handle chat input submission
  panels.chat.onSubmit(async (input) => {
    // Check for slash commands
    if (input.startsWith('/')) {
      if (handleSlashCommand(input)) {
        screen.render();
        return;
      }
    }

    // Run the agent loop
    let streamContent = '';

    await runAgentLoop(input, {
      onStreamStart: () => {
        panels.chat.setStatus('AI is thinking...');
        streamContent = '';
      },

      onStreamChunk: (content) => {
        streamContent += content;
        panels.chat.updateStreaming(streamContent);
      },

      onStreamEnd: (content) => {
        panels.chat.setStatus('Ready');
      },

      onToolCallStart: (toolCall: ToolCall) => {
        panels.chat.setStatus(`Running tool: ${toolCall.name}...`);
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'tool',
          content: `Executing: ${toolCall.name}`,
          timestamp: new Date(),
          toolCalls: [toolCall],
        });
      },

      onToolCallEnd: (toolCall: ToolCall, result: string) => {
        panels.chat.setStatus('Processing result...');
        // Refresh file browser in case files changed
        panels.files.refresh();
      },

      onError: (error) => {
        panels.chat.setStatus('Error occurred');
        panels.chat.addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: `Error: ${error.message}`,
          timestamp: new Date(),
        });
      },
    });

    // Final render
    screen.render();
  });

  // Initial render
  screen.render();

  // Show welcome message
  const config = loadConfig();
  panels.chat.addMessage({
    id: crypto.randomUUID(),
    role: 'system',
    content: `CottCode initialized!\nModel: ${config.defaultModel}\nWorking directory: ${workingDir}\n\nType a message to start coding with AI, or /help for commands.`,
    timestamp: new Date(),
  });
  screen.render();
}

// Handle uncaught errors gracefully
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
  process.exit(1);
});

// Run the app
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
