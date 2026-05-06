// ============================================================================
// Lu_One AI Interaction Framework — Runtime Settings (Phase 2C)
// Minimal settings for AI provider configuration. Stored in FrameworkDB
// under key "settings:default". No complex settings UI.
// ============================================================================

import type { FrameworkDB } from '../core/profile-schema';

// ============================================================================
// Types
// ============================================================================

export type AIProvider = 'mock' | 'openai-compatible';

export interface RuntimeSettings {
  id: string;
  provider: AIProvider;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature: number;
  maxTokens: number;
}

// ============================================================================
// Defaults
// ============================================================================

const SETTINGS_KEY = 'settings:default';

export function createDefaultSettings(): RuntimeSettings {
  return {
    id: 'default',
    provider: 'mock',
    baseUrl: 'https://api.openai.com',
    model: 'gpt-4o-mini',
    apiKey: '',
    temperature: 0.7,
    maxTokens: 4096,
  };
}

// ============================================================================
// Persistence
// ============================================================================

export async function loadSettings(db: FrameworkDB): Promise<RuntimeSettings> {
  const stored = await db.load<RuntimeSettings>(SETTINGS_KEY);
  if (stored) return stored;
  const defaults = createDefaultSettings();
  await db.save(SETTINGS_KEY, defaults);
  return defaults;
}

export async function saveSettings(
  db: FrameworkDB,
  settings: RuntimeSettings,
): Promise<void> {
  await db.save(SETTINGS_KEY, settings);
}
