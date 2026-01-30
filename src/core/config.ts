// Configuration management
import { homedir } from 'os';
import { join } from 'path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import type { Config } from './types';

const CONFIG_DIR = join(homedir(), '.cottcode');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');
const SESSIONS_DIR = join(CONFIG_DIR, 'sessions');

// Default configuration
const defaultConfig: Config = {
  openrouterApiKey: '',
  defaultModel: 'anthropic/claude-sonnet-4.5',
  theme: 'btop',
  workingDirectory: process.cwd(),
};

// Ensure config directory exists
export function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
  if (!existsSync(SESSIONS_DIR)) {
    mkdirSync(SESSIONS_DIR, { recursive: true });
  }
}

// Load configuration
export function loadConfig(): Config {
  ensureConfigDir();

  if (existsSync(CONFIG_FILE)) {
    try {
      const content = readFileSync(CONFIG_FILE, 'utf-8');
      const loaded = JSON.parse(content);
      return { ...defaultConfig, ...loaded };
    } catch (error) {
      console.error('Failed to load config:', error);
      return defaultConfig;
    }
  }

  return defaultConfig;
}

// Save configuration
export function saveConfig(config: Partial<Config>): void {
  ensureConfigDir();

  const current = loadConfig();
  const updated = { ...current, ...config };

  writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2));
}

// Check if API key is configured
export function hasApiKey(): boolean {
  const config = loadConfig();
  return config.openrouterApiKey.length > 0;
}

// Get API key
export function getApiKey(): string {
  // First check environment variable
  const envKey = process.env.OPENROUTER_API_KEY;
  if (envKey) {
    return envKey;
  }

  // Then check config file
  const config = loadConfig();
  return config.openrouterApiKey;
}

// Get sessions directory
export function getSessionsDir(): string {
  ensureConfigDir();
  return SESSIONS_DIR;
}

// Get config directory
export function getConfigDir(): string {
  ensureConfigDir();
  return CONFIG_DIR;
}
