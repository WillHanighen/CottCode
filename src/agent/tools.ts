// Tool definitions for the AI agent
import type { ToolDefinition } from '../core/types';

// Tool schema definitions for OpenRouter
export const toolSchemas: ToolDefinition[] = [
  {
    name: 'read_file',
    description: 'Read the contents of a file at the given path',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'The path to the file to read (relative to working directory or absolute)',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'write_file',
    description: 'Write content to a file, creating it if it does not exist or overwriting if it does',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'The path to the file to write',
        },
        content: {
          type: 'string',
          description: 'The content to write to the file',
        },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'edit_file',
    description: 'Make a targeted edit to a file by replacing specific text. Use this for small changes to existing files.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'The path to the file to edit',
        },
        old_text: {
          type: 'string',
          description: 'The exact text to find and replace (must match exactly)',
        },
        new_text: {
          type: 'string',
          description: 'The text to replace it with',
        },
      },
      required: ['path', 'old_text', 'new_text'],
    },
  },
  {
    name: 'list_directory',
    description: 'List files and directories in a given path',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'The directory path to list (defaults to current directory)',
        },
      },
      required: [],
    },
  },
  {
    name: 'search_files',
    description: 'Search for files matching a name pattern',
    parameters: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'The pattern to search for (supports * wildcard)',
        },
        path: {
          type: 'string',
          description: 'The directory to search in (defaults to current directory)',
        },
      },
      required: ['pattern'],
    },
  },
  {
    name: 'search_in_files',
    description: 'Search for a text pattern within file contents',
    parameters: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'The text or regex pattern to search for',
        },
        path: {
          type: 'string',
          description: 'The directory to search in (defaults to current directory)',
        },
      },
      required: ['pattern'],
    },
  },
  {
    name: 'run_command',
    description: 'Execute a shell command and return its output. Use for running tests, installing packages, git operations, etc.',
    parameters: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: 'The command to execute',
        },
        working_directory: {
          type: 'string',
          description: 'Optional working directory for the command',
        },
      },
      required: ['command'],
    },
  },
];

// Tool name type for type safety
export type ToolName =
  | 'read_file'
  | 'write_file'
  | 'edit_file'
  | 'list_directory'
  | 'search_files'
  | 'search_in_files'
  | 'run_command';

// Exported for use in other modules
export const agentTools = toolSchemas;
