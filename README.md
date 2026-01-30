# CottCode - AI Coding TUI Assistant

A btop-style terminal user interface for AI-powered coding assistance. Built with BunJS, TypeScript, and blessed-contrib.

## Features

- **btop-style Dashboard Layout**: Four-panel interface with chat, file browser, history, and code preview
- **Agentic AI Coding**: AI can read, write, edit files and run commands autonomously
- **File Context**: Use `@filename` to include file contents as context in your prompts
- **Streaming Responses**: Real-time token-by-token AI response display
- **Session Management**: Create, switch, and manage multiple conversation sessions
- **Keyboard Navigation**: Tab to cycle panels, number keys for quick access

## Installation

```bash
# Clone and install dependencies
cd CottCode
bun install
```

## Usage

```bash
# Start the app
bun start

# Or run in development mode with auto-reload
bun dev
```

On first run, you'll be prompted to enter your OpenRouter API key. Get one at [openrouter.ai/keys](https://openrouter.ai/keys).

## Dashboard Layout

```
┌─────────────────────────────────────┬──────────────────────┐
│                                     │   Conversation       │
│           Chat Panel                │   History            │
│         (messages + input)          │   (session list)     │
│                                     │                      │
├─────────────────────────────────────┼──────────────────────┤
│                                     │                      │
│        Code Preview                 │   File Browser       │
│   (shows selected file contents)    │   (directory tree)   │
│                                     │                      │
└─────────────────────────────────────┴──────────────────────┘
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Cycle focus between panels |
| `Shift+Tab` | Cycle focus backwards |
| `1` | Focus Chat panel |
| `2` | Focus Files panel |
| `3` | Focus History panel |
| `4` | Focus Preview panel |
| `Enter` | Submit message (in chat) |
| `Escape` | Return focus to chat |
| `Ctrl+C` | Exit application |
| `n` | New session (in history panel) |
| `d` | Delete session (in history panel) |
| `Backspace` | Go up directory (in files panel) |

## Slash Commands

| Command | Description |
|---------|-------------|
| `/help` | Show available commands |
| `/clear` | Clear chat history |
| `/new [name]` | Start a new session |
| `/sessions` | List all sessions |
| `/switch <n>` | Switch to session number n |
| `/cd <path>` | Change working directory |
| `/setup` | Re-run initial setup |
| `/exit` | Exit the application |

## File Context

Reference files in your prompts using the `@` syntax:

```
@src/index.ts explain this code
```

```
@package.json what dependencies does this use?
```

Multiple files can be referenced:

```
@src/api.ts @src/types.ts refactor these to use a shared interface
```

## Agent Tools

The AI has access to these tools for agentic coding:

| Tool | Description |
|------|-------------|
| `read_file` | Read file contents |
| `write_file` | Write/create files |
| `edit_file` | Make targeted edits (search/replace) |
| `list_directory` | List directory contents |
| `search_files` | Search for files by name pattern |
| `search_in_files` | Grep for patterns in files |
| `run_command` | Execute shell commands |

## Configuration

Configuration is stored in `~/.cottcode/config.json`:

```json
{
  "openrouterApiKey": "sk-or-...",
  "defaultModel": "anthropic/claude-sonnet-4.5",
  "theme": "btop"
}
```

Environment variable `OPENROUTER_API_KEY` takes precedence over the config file.

## Supported Models

### Frontier Models
- **Claude Opus 4.5** - Best-in-class reasoning, complex engineering
- **Claude Sonnet 4.5** - Optimal for agentic coding (recommended)
- **GPT-5.2-Codex** - OpenAI's latest coding model with reasoning effort control
- **Gemini 3 Pro** - Google's top reasoning model
- **Grok 3** - xAI flagship

### Open Weight Models
- **DeepSeek R1** - 671B reasoning model (o1-level performance, MIT licensed)
- **DeepSeek V3** - 685B MoE, excellent at coding
- **Qwen 2.5 Coder 32B** - 88.4% HumanEval (beats GPT-4)
- **Llama 4 Maverick 405B** - Meta's latest flagship
- **Codestral 2501** - Mistral's coding specialist (80+ languages)

### Free Tiers (Rate Limited)
- DeepSeek R1 (Free)
- Gemini 2.0 Flash (Free)
- Llama 3.3 70B (Free)

## Tech Stack

- **Runtime**: BunJS
- **Language**: TypeScript
- **TUI Framework**: blessed + blessed-contrib
- **Prompts**: @clack/prompts
- **AI Provider**: OpenRouter

## License

MIT
