// Agentic loop - handles the conversation flow with tool calling
import { chat, chatStream } from '../core/openrouter';
import { executeTool, formatToolResult } from './executor';
import { getStore } from '../core/state';
import { parseFileReferences, formatFileContexts } from '../utils/parser';
import type { Message, ToolCall } from '../core/types';
import type { ToolName } from './tools';

export interface AgentCallbacks {
  onStreamStart: () => void;
  onStreamChunk: (content: string) => void;
  onStreamEnd: (content: string) => void;
  onToolCallStart: (toolCall: ToolCall) => void;
  onToolCallEnd: (toolCall: ToolCall, result: string) => void;
  onError: (error: Error) => void;
}

// Maximum number of tool call iterations to prevent infinite loops
const MAX_ITERATIONS = 10;

// Run the agent loop for a user message
export async function runAgentLoop(
  userInput: string,
  callbacks: AgentCallbacks
): Promise<void> {
  const store = getStore();
  const state = store.getState();
  const workingDir = state.currentDirectory;

  // Parse @file references from input
  const { cleanInput, contexts } = parseFileReferences(userInput, workingDir);
  
  // Add file contexts to state
  for (const ctx of contexts) {
    store.addFileContext(ctx);
  }

  // Build enhanced user message with file context
  let enhancedInput = cleanInput;
  if (contexts.length > 0) {
    enhancedInput += formatFileContexts(contexts);
  }

  // Add user message
  const userMessage: Message = {
    id: crypto.randomUUID(),
    role: 'user',
    content: enhancedInput,
    timestamp: new Date(),
  };
  store.addMessage(userMessage);

  // Run the agentic loop
  let iterations = 0;
  let continueLoop = true;

  while (continueLoop && iterations < MAX_ITERATIONS) {
    iterations++;
    store.setProcessing(true);

    try {
      // Get current messages
      const messages = store.getState().messages;

      // Use streaming for better UX
      callbacks.onStreamStart();
      let fullContent = '';
      let toolCalls: Array<{
        id: string;
        name: string;
        arguments: Record<string, unknown>;
      }> = [];

      for await (const chunk of chatStream(messages, workingDir)) {
        if (chunk.type === 'content' && chunk.content) {
          fullContent += chunk.content;
          callbacks.onStreamChunk(chunk.content);
        } else if (chunk.type === 'tool_call' && chunk.toolCall) {
          toolCalls.push(chunk.toolCall);
        } else if (chunk.type === 'done') {
          break;
        }
      }

      callbacks.onStreamEnd(fullContent);

      // If there's text content, add assistant message
      if (fullContent) {
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: fullContent,
          timestamp: new Date(),
          toolCalls: toolCalls.length > 0
            ? toolCalls.map((tc) => ({
                id: tc.id,
                name: tc.name,
                arguments: tc.arguments,
                status: 'pending' as const,
              }))
            : undefined,
        };
        store.addMessage(assistantMessage);
      }

      // If there are tool calls, execute them
      if (toolCalls.length > 0) {
        for (const tc of toolCalls) {
          const toolCall: ToolCall = {
            id: tc.id,
            name: tc.name,
            arguments: tc.arguments,
            status: 'running',
          };

          callbacks.onToolCallStart(toolCall);

          // Execute the tool
          const result = await executeTool(
            tc.name as ToolName,
            tc.arguments,
            workingDir
          );
          const formattedResult = formatToolResult(result);

          toolCall.status = result.success ? 'completed' : 'error';
          toolCall.result = formattedResult;

          callbacks.onToolCallEnd(toolCall, formattedResult);

          // Add tool result message
          const toolMessage: Message = {
            id: crypto.randomUUID(),
            role: 'tool',
            content: formattedResult,
            timestamp: new Date(),
            toolCallId: tc.id,
          };
          store.addMessage(toolMessage);
        }

        // Continue loop to let AI process tool results
        continueLoop = true;
      } else {
        // No tool calls, we're done
        continueLoop = false;
      }
    } catch (error) {
      callbacks.onError(error instanceof Error ? error : new Error(String(error)));
      continueLoop = false;
    }
  }

  if (iterations >= MAX_ITERATIONS) {
    callbacks.onError(new Error('Agent reached maximum iterations limit'));
  }

  store.setProcessing(false);
  store.clearFileContexts();
}

// Simple non-streaming chat for quick responses
export async function quickChat(userInput: string): Promise<string> {
  const store = getStore();
  const state = store.getState();
  const workingDir = state.currentDirectory;

  // Parse @file references
  const { cleanInput, contexts } = parseFileReferences(userInput, workingDir);
  
  let enhancedInput = cleanInput;
  if (contexts.length > 0) {
    enhancedInput += formatFileContexts(contexts);
  }

  const userMessage: Message = {
    id: crypto.randomUUID(),
    role: 'user',
    content: enhancedInput,
    timestamp: new Date(),
  };
  store.addMessage(userMessage);

  const messages = store.getState().messages;
  const response = await chat(messages, workingDir);

  const assistantMessage: Message = {
    id: crypto.randomUUID(),
    role: 'assistant',
    content: response.content,
    timestamp: new Date(),
  };
  store.addMessage(assistantMessage);

  return response.content;
}
