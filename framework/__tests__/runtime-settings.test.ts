import { describe, it, expect, beforeEach } from 'vitest';
import { createFakeDB } from './helpers/fake-db';
import type { FrameworkDB } from '../core/profile-schema';
import {
  createDefaultSettings,
  loadSettings,
  saveSettings,
} from '../transport/runtime-settings';
import type { RuntimeSettings } from '../transport/runtime-settings';

describe('Runtime Settings', () => {
  let db: FrameworkDB;

  beforeEach(() => {
    db = createFakeDB();
  });

  it('createDefaultSettings returns mock provider defaults', () => {
    const settings = createDefaultSettings();
    expect(settings.id).toBe('default');
    expect(settings.provider).toBe('mock');
    expect(settings.model).toBe('gpt-4o-mini');
    expect(settings.temperature).toBe(0.7);
    expect(settings.maxTokens).toBe(4096);
  });

  it('loadSettings returns defaults when no settings stored', async () => {
    const settings = await loadSettings(db);
    expect(settings.id).toBe('default');
    expect(settings.provider).toBe('mock');
  });

  it('loadSettings persists defaults on first call', async () => {
    await loadSettings(db);
    // Second call should load from DB, not recreate defaults
    const settings = await db.load<RuntimeSettings>('settings:default');
    expect(settings).not.toBeNull();
    expect(settings!.provider).toBe('mock');
  });

  it('saveSettings + loadSettings round-trip', async () => {
    const custom: RuntimeSettings = {
      id: 'default',
      provider: 'openai-compatible',
      baseUrl: 'https://my-api.example.com',
      model: 'custom-model',
      apiKey: 'sk-custom',
      temperature: 0.3,
      maxTokens: 2048,
    };
    await saveSettings(db, custom);
    const loaded = await loadSettings(db);
    expect(loaded).toEqual(custom);
  });

  it('settings key is settings:default', async () => {
    await loadSettings(db);
    const stored = await db.load('settings:default');
    expect(stored).not.toBeNull();
  });
});
