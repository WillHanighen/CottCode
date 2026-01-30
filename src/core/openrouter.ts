// OpenRouter API client wrapper
// Using direct fetch since the SDK has different API structure
import { getApiKey, loadConfig } from './config';
import type { Message, OpenRouterMessage } from './types';
import { toolSchemas } from '../agent/tools';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Convert internal messages to OpenRouter format
export function convertMessages(messages: Message[]): OpenRouterMessage[] {
  return messages.map((msg) => {
    const converted: OpenRouterMessage = {
      role: msg.role,
      content: msg.content,
    };

    if (msg.toolCalls && msg.toolCalls.length > 0) {
      converted.tool_calls = msg.toolCalls.map((tc) => ({
        id: tc.id,
        type: 'function' as const,
        function: {
          name: tc.name,
          arguments: JSON.stringify(tc.arguments),
        },
      }));
    }

    if (msg.toolCallId) {
      converted.tool_call_id = msg.toolCallId;
    }

    return converted;
  });
}

// System prompt for the AI coding assistant
export function getSystemPrompt(workingDir: string): string {
  return `You are CottCode, an AI coding assistant running in a terminal interface.

Current working directory: ${workingDir}

You have access to the following tools to help with coding tasks:
- read_file: Read the contents of a file
- write_file: Write content to a file (creates or overwrites)
- edit_file: Make targeted edits to a file using search/replace
- list_directory: List files and directories
- search_files: Search for files by name pattern
- search_in_files: Search for text patterns in file contents
- run_command: Execute a shell command

When helping with coding tasks:
1. First understand what the user wants to accomplish
2. Read relevant files to understand the current state
3. Make changes incrementally, explaining what you're doing
4. Verify changes by reading files after writing

For code changes:
- Use edit_file for targeted changes to existing files
- Use write_file for creating new files or complete rewrites
- Always show the user what changes you're making

Be concise but helpful. Focus on solving the user's coding problems effectively.`;
}

// Initialize check
export function initializeOpenRouter(): void {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('OpenRouter API key not configured');
  }
}

// Non-streaming chat completion
export async function chat(
  messages: Message[],
  workingDir: string,
  model?: string
): Promise<{
  content: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }>;
}> {
  const apiKey = getApiKey();
  const config = loadConfig();

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://github.com/cottcode',
      'X-Title': 'CottCode',
    },
    body: JSON.stringify({
      model: model || config.defaultModel,
      messages: [
        { role: 'system', content: getSystemPrompt(workingDir) },
        ...convertMessages(messages),
      ],
      tools: toolSchemas.map((tool) => ({
        type: 'function' as const,
        function: tool,
      })),
      tool_choice: 'auto',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${error}`);
  }

  const data = await response.json() as any;
  const choice = data.choices?.[0];
  if (!choice) {
    throw new Error('No response from OpenRouter');
  }

  const result: {
    content: string;
    toolCalls?: Array<{
      id: string;
      name: string;
      arguments: Record<string, unknown>;
    }>;
  } = {
    content: choice.message?.content || '',
  };

  if (choice.message?.tool_calls && choice.message.tool_calls.length > 0) {
    result.toolCalls = choice.message.tool_calls.map((tc: any) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: JSON.parse(tc.function.arguments || '{}'),
    }));
  }

  return result;
}

// Streaming chat completion
export async function* chatStream(
  messages: Message[],
  workingDir: string,
  model?: string
): AsyncGenerator<{
  type: 'content' | 'tool_call' | 'done';
  content?: string;
  toolCall?: {
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  };
}> {
  const apiKey = getApiKey();
  const config = loadConfig();

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://github.com/cottcode',
      'X-Title': 'CottCode',
    },
    body: JSON.stringify({
      model: model || config.defaultModel,
      messages: [
        { role: 'system', content: getSystemPrompt(workingDir) },
        ...convertMessages(messages),
      ],
      tools: toolSchemas.map((tool) => ({
        type: 'function' as const,
        function: tool,
      })),
      tool_choice: 'auto',
      stream: true,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${error}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  let currentToolCall: {
    id: string;
    name: string;
    argumentsJson: string;
  } | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6);
      if (data === '[DONE]') {
        if (currentToolCall) {
          try {
            yield {
              type: 'tool_call',
              toolCall: {
                id: currentToolCall.id,
                name: currentToolCall.name,
                arguments: JSON.parse(currentToolCall.argumentsJson || '{}'),
              },
            };
          } catch {
            // Invalid JSON, skip
          }
        }
        yield { type: 'done' };
        return;
      }

      try {
        const chunk = JSON.parse(data) as any;
        const delta = chunk.choices?.[0]?.delta;
        if (!delta) continue;

        // Content chunk
        if (delta.content) {
          yield { type: 'content', content: delta.content };
        }

        // Tool call chunks
        if (delta.tool_calls && delta.tool_calls.length > 0) {
          for (const tc of delta.tool_calls) {
            if (tc.id) {
              // New tool call starting
              if (currentToolCall) {
                try {
                  yield {
                    type: 'tool_call',
                    toolCall: {
                      id: currentToolCall.id,
                      name: currentToolCall.name,
                      arguments: JSON.parse(currentToolCall.argumentsJson || '{}'),
                    },
                  };
                } catch {
                  // Invalid JSON, skip
                }
              }
              currentToolCall = {
                id: tc.id,
                name: tc.function?.name || '',
                argumentsJson: tc.function?.arguments || '',
              };
            } else if (currentToolCall) {
              // Continue building current tool call
              if (tc.function?.name) {
                currentToolCall.name += tc.function.name;
              }
              if (tc.function?.arguments) {
                currentToolCall.argumentsJson += tc.function.arguments;
              }
            }
          }
        }

        // Check for finish
        if (chunk.choices?.[0]?.finish_reason) {
          if (currentToolCall) {
            try {
              yield {
                type: 'tool_call',
                toolCall: {
                  id: currentToolCall.id,
                  name: currentToolCall.name,
                  arguments: JSON.parse(currentToolCall.argumentsJson || '{}'),
                },
              };
            } catch {
              // Invalid JSON, skip
            }
          }
          yield { type: 'done' };
        }
      } catch {
        // Invalid JSON, skip line
      }
    }
  }
}
