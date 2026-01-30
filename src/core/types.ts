// Core type definitions

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: string;
  status: 'pending' | 'running' | 'completed' | 'error';
}

export interface Session {
  id: string;
  name: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FileContext {
  path: string;
  content: string;
  language?: string;
}

export interface Config {
  openrouterApiKey: string;
  defaultModel: string;
  theme: string;
  workingDirectory: string;
}

// Tool definitions for the agent
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required: string[];
  };
}

// OpenRouter message format
export interface OpenRouterMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string;
    };
  }>;
  tool_call_id?: string;
}

// File system entry
export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  size?: number;
  modified?: Date;
}

// Dashboard panel types
export type PanelId = 'chat' | 'files' | 'history' | 'preview';

export interface PanelConfig {
  id: PanelId;
  title: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
}
