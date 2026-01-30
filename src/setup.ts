// Initial setup flow using Clack prompts
import * as p from '@clack/prompts';
import chalk from 'chalk';
import { loadConfig, saveConfig, hasApiKey, getApiKey } from './core/config';

// Model entry type - can be a model or a section header
export type ModelEntry = {
  value: string;
  label: string;
  isSection?: boolean;
};

// Available models on OpenRouter - organized by category
export const models: ModelEntry[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // ANTHROPIC CLAUDE - Latest Generation
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ ANTHROPIC CLAUDE ═══', isSection: true },
  { value: 'anthropic/claude-opus-4.5', label: '🏆 Claude Opus 4.5 - Frontier reasoning, complex engineering' },
  { value: 'anthropic/claude-sonnet-4.5', label: '⭐ Claude Sonnet 4.5 - Best balance of speed & capability' },
  { value: 'anthropic/claude-haiku-4.5', label: '⚡ Claude Haiku 4.5 - Fast & efficient' },

  // ═══════════════════════════════════════════════════════════════════════════
  // OPENAI GPT-5.2 CODEX - Latest Coding Models
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ OPENAI GPT-5.2 CODEX ═══', isSection: true },
  { value: 'openai/gpt-5.2-codex', label: '🔥 GPT-5.2-Codex - State-of-the-art agentic coding' },
  { value: 'openai/gpt-5.2-codex:high', label: 'GPT-5.2-Codex (High Effort) - Extended reasoning' },
  { value: 'openai/gpt-5.2-codex:medium', label: 'GPT-5.2-Codex (Medium Effort) - Balanced' },
  { value: 'openai/gpt-5.2-codex:low', label: 'GPT-5.2-Codex (Low Effort) - Fast responses' },
  { value: 'openai/gpt-5.2', label: 'GPT-5.2 - General purpose frontier model' },
  { value: 'openai/gpt-5.1', label: 'GPT-5.1 - Affordable frontier' },
  { value: 'openai/gpt-4o', label: 'GPT-4o - Multimodal, fast' },

  // ═══════════════════════════════════════════════════════════════════════════
  // Moonshot AI
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ MOONSHOT AI ═══', isSection: true },
  { value: 'moonshotai/kimi-k2.5', label: '🌙 Kimi K2.5 - Latest open-weight flagship' },
  { value: 'moonshotai/kimi-k2-thinking', label: 'Kimi K2 Thinking - Reasoning model' },

  // ═══════════════════════════════════════════════════════════════════════════
  // GOOGLE GEMINI
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ GOOGLE GEMINI ═══', isSection: true },
  { value: 'google/gemini-3-pro', label: 'Gemini 3 Pro - Top reasoning benchmarks' },
  { value: 'google/gemini-2.5-pro', label: 'Gemini 2.5 Pro - Advanced multimodal' },
  { value: 'google/gemini-2.0-flash', label: 'Gemini 2.0 Flash - Fast & capable' },
  { value: 'google/gemini-2.0-flash-thinking', label: 'Gemini 2.0 Flash Thinking - Reasoning mode' },

  // ═══════════════════════════════════════════════════════════════════════════
  // DEEPSEEK - Open Weight Reasoning & Coding
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ DEEPSEEK (Open Weight) ═══', isSection: true },
  { value: 'deepseek/deepseek-r1', label: '🧠 DeepSeek R1 - 671B reasoning (o1-level)' },
  { value: 'deepseek/deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 Distill Llama 70B' },
  { value: 'deepseek/deepseek-r1-distill-qwen-32b', label: 'DeepSeek R1 Distill Qwen 32B' },
  { value: 'deepseek/deepseek-v3', label: 'DeepSeek V3 - 685B MoE, excellent coding' },
  { value: 'deepseek/deepseek-coder-v2', label: 'DeepSeek Coder V2 - 236B specialized' },
  { value: 'deepseek/deepseek-coder-v2-lite', label: 'DeepSeek Coder V2 Lite - 16B efficient' },

  // ═══════════════════════════════════════════════════════════════════════════
  // META LLAMA - Open Weight
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ META LLAMA (Open Weight) ═══', isSection: true },
  { value: 'meta-llama/llama-4-maverick-405b', label: 'Llama 4 Maverick 405B - Latest flagship' },
  { value: 'meta-llama/llama-4-scout-109b', label: 'Llama 4 Scout 109B - Efficient large' },
  { value: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B - Best open 70B' },
  { value: 'meta-llama/llama-3.1-405b-instruct', label: 'Llama 3.1 405B - Massive open model' },

  // ═══════════════════════════════════════════════════════════════════════════
  // QWEN - Alibaba Open Weight
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ QWEN / ALIBABA (Open Weight) ═══', isSection: true },
  { value: 'qwen/qwen3-235b-instruct', label: 'Qwen 3 235B - Latest flagship' },
  { value: 'qwen/qwen3-72b-instruct', label: 'Qwen 3 72B - Powerful & efficient' },
  { value: 'qwen/qwen2.5-coder-32b-instruct', label: '💻 Qwen 2.5 Coder 32B - 88.4% HumanEval' },
  { value: 'qwen/qwen2.5-coder-7b-instruct', label: 'Qwen 2.5 Coder 7B - Fast local coding' },

  // ═══════════════════════════════════════════════════════════════════════════
  // MISTRAL - Open Weight
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ MISTRAL (Open Weight) ═══', isSection: true },
  { value: 'mistralai/mistral-large-2', label: 'Mistral Large 2 - 123B flagship' },
  { value: 'mistralai/codestral-2501', label: '💻 Codestral 2501 - 80+ languages' },
  { value: 'mistralai/codestral-mamba', label: 'Codestral Mamba - Ultra-fast coding' },
  { value: 'mistralai/mistral-nemo', label: 'Mistral Nemo 12B - Efficient local' },

  // ═══════════════════════════════════════════════════════════════════════════
  // xAI GROK
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ xAI GROK ═══', isSection: true },
  { value: 'x-ai/grok-4.1', label: 'Grok 4.1 - xAI flagship' },
  { value: 'x-ai/grok-3-mini', label: 'Grok 3 Mini - Fast reasoning' },

  // ═══════════════════════════════════════════════════════════════════════════
  // FREE TIERS (Limited)
  // ═══════════════════════════════════════════════════════════════════════════
  { value: '', label: '═══ FREE TIERS (Rate Limited) ═══', isSection: true },
  { value: 'deepseek/deepseek-r1:free', label: '🆓 DeepSeek R1 (Free)' },
  { value: 'google/gemini-2.0-flash:free', label: '🆓 Gemini 2.0 Flash (Free)' },
  { value: 'meta-llama/llama-3.3-70b-instruct:free', label: '🆓 Llama 3.3 70B (Free)' },
];

// Run the setup flow
export async function runSetup(): Promise<boolean> {
  console.clear();
  
  p.intro(chalk.cyan.bold('CottCode Setup'));

  // Check for existing API key
  const existingKey = getApiKey();
  let apiKey = existingKey;

  if (!existingKey) {
    // No API key configured, prompt for one
    p.note(
      'You need an OpenRouter API key to use CottCode.\n' +
      'Get one at: https://openrouter.ai/keys',
      'API Key Required'
    );

    const keyInput = await p.text({
      message: 'Enter your OpenRouter API key:',
      placeholder: 'sk-or-v1-...',
      validate: (value) => {
        if (!value || value.length < 10) {
          return 'Please enter a valid API key';
        }
        return undefined;
      },
    });

    if (p.isCancel(keyInput)) {
      p.cancel('Setup cancelled');
      return false;
    }

    apiKey = keyInput as string;
  } else {
    // API key exists, ask if they want to change it
    const changeKey = await p.confirm({
      message: 'API key already configured. Would you like to change it?',
      initialValue: false,
    });

    if (p.isCancel(changeKey)) {
      p.cancel('Setup cancelled');
      return false;
    }

    if (changeKey) {
      const keyInput = await p.text({
        message: 'Enter your new OpenRouter API key:',
        placeholder: 'sk-or-v1-...',
        validate: (value) => {
          if (!value || value.length < 10) {
            return 'Please enter a valid API key';
          }
          return undefined;
        },
      });

      if (p.isCancel(keyInput)) {
        p.cancel('Setup cancelled');
        return false;
      }

      apiKey = keyInput as string;
    }
  }

  // Select default model (filter out section headers for Clack)
  const config = loadConfig();
  const selectableModels = models.filter(m => !m.isSection && m.value);
  const modelSelect = await p.select({
    message: 'Select your default AI model:',
    options: selectableModels,
    initialValue: config.defaultModel,
  });

  if (p.isCancel(modelSelect)) {
    p.cancel('Setup cancelled');
    return false;
  }

  // Save configuration
  saveConfig({
    openrouterApiKey: apiKey!,
    defaultModel: modelSelect as string,
  });

  p.outro(chalk.green('Setup complete! Starting CottCode...'));

  return true;
}

// Quick check if setup is needed
export function needsSetup(): boolean {
  return !hasApiKey();
}

// Run setup if needed, otherwise continue
export async function ensureSetup(): Promise<boolean> {
  if (needsSetup()) {
    return runSetup();
  }
  return true;
}
