// Application state management
import type { Message, Session, FileContext } from './types';

export interface AppState {
  // Current session
  currentSession: Session | null;
  sessions: Session[];

  // Chat state
  messages: Message[];
  isProcessing: boolean;
  streamingContent: string;

  // File browser state
  currentDirectory: string;
  selectedFile: string | null;
  fileContents: string | null;

  // UI state
  focusedPanel: 'chat' | 'files' | 'history' | 'preview';

  // File context for AI
  fileContexts: FileContext[];
}

// Create initial state
export function createInitialState(workingDir: string): AppState {
  return {
    currentSession: null,
    sessions: [],
    messages: [],
    isProcessing: false,
    streamingContent: '',
    currentDirectory: workingDir,
    selectedFile: null,
    fileContents: null,
    focusedPanel: 'chat',
    fileContexts: [],
  };
}

// State store with event emitter pattern
type StateListener = (state: AppState) => void;

class StateStore {
  private state: AppState;
  private listeners: Set<StateListener> = new Set();

  constructor(initialState: AppState) {
    this.state = initialState;
  }

  getState(): AppState {
    return this.state;
  }

  setState(partial: Partial<AppState>): void {
    this.state = { ...this.state, ...partial };
    this.notifyListeners();
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  // Convenience methods
  addMessage(message: Message): void {
    this.setState({
      messages: [...this.state.messages, message],
    });
  }

  updateLastMessage(content: string): void {
    const messages = [...this.state.messages];
    const lastMsg = messages[messages.length - 1];
    if (messages.length > 0 && lastMsg) {
      messages[messages.length - 1] = {
        id: lastMsg.id,
        role: lastMsg.role,
        content,
        timestamp: lastMsg.timestamp,
        toolCalls: lastMsg.toolCalls,
        toolCallId: lastMsg.toolCallId,
      };
      this.setState({ messages });
    }
  }

  setProcessing(isProcessing: boolean): void {
    this.setState({ isProcessing });
  }

  setStreamingContent(content: string): void {
    this.setState({ streamingContent: content });
  }

  appendStreamingContent(chunk: string): void {
    this.setState({
      streamingContent: this.state.streamingContent + chunk,
    });
  }

  selectFile(path: string | null, contents: string | null): void {
    this.setState({
      selectedFile: path,
      fileContents: contents,
    });
  }

  setCurrentDirectory(dir: string): void {
    this.setState({ currentDirectory: dir });
  }

  setFocusedPanel(panel: AppState['focusedPanel']): void {
    this.setState({ focusedPanel: panel });
  }

  addFileContext(context: FileContext): void {
    // Avoid duplicates
    const existing = this.state.fileContexts.find((c) => c.path === context.path);
    if (!existing) {
      this.setState({
        fileContexts: [...this.state.fileContexts, context],
      });
    }
  }

  clearFileContexts(): void {
    this.setState({ fileContexts: [] });
  }

  // Session management
  createSession(name?: string): Session {
    const session: Session = {
      id: crypto.randomUUID(),
      name: name || `Session ${this.state.sessions.length + 1}`,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.setState({
      sessions: [...this.state.sessions, session],
      currentSession: session,
      messages: [],
    });
    return session;
  }

  switchSession(sessionId: string): void {
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (session) {
      // Save current messages to current session
      if (this.state.currentSession) {
        const sessions = this.state.sessions.map((s) =>
          s.id === this.state.currentSession!.id
            ? { ...s, messages: this.state.messages, updatedAt: new Date() }
            : s
        );
        this.setState({ sessions });
      }
      // Load new session
      this.setState({
        currentSession: session,
        messages: session.messages,
      });
    }
  }
}

// Global store instance
let store: StateStore | null = null;

export function initializeStore(workingDir: string): StateStore {
  store = new StateStore(createInitialState(workingDir));
  return store;
}

export function getStore(): StateStore {
  if (!store) {
    throw new Error('Store not initialized. Call initializeStore first.');
  }
  return store;
}
