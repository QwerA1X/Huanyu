import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { AIConfig, Message } from '../core/profile-schema';
import { createAIClient } from '../transport/ai-client';
import type { RuntimeSettings } from '../transport/runtime-settings';

function makeSettings(overrides?: Partial<RuntimeSettings>): RuntimeSettings {
  return {
    id: 'default',
    provider: 'openai-compatible',
    baseUrl: 'https://test.api.example.com',
    model: 'test-model',
    apiKey: 'sk-test-key',
    temperature: 0.7,
    maxTokens: 4096,
    ...overrides,
  };
}

const messages: Message[] = [
  { role: 'system', content: 'You are helpful.' },
  { role: 'user', content: 'Hello' },
];

describe('AI Client — mock provider', () => {
  it('returns mock response without network call', async () => {
    const client = createAIClient(makeSettings({ provider: 'mock' }));
    const result = await client.completeChat(messages);
    expect(result).toContain('<正文>');
    expect(result).toContain('<命令>');
  });
});

describe('AI Client — OpenAI-compatible provider', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds correct request body and headers', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Hello back!' } }],
      }),
    });
    vi.stubGlobal('fetch', fetch);

    const settings = makeSettings();
    const client = createAIClient(settings);
    await client.completeChat(messages);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];

    expect(url).toBe('https://test.api.example.com/v1/chat/completions');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer sk-test-key',
    });

    const parsedBody = JSON.parse(init.body as string);
    expect(parsedBody.model).toBe('test-model');
    expect(parsedBody.temperature).toBe(0.7);
    expect(parsedBody.max_tokens).toBe(4096);
    expect(parsedBody.messages).toEqual(messages);
  });

  it('uses AIConfig overrides when provided', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Hi' } }],
      }),
    });
    vi.stubGlobal('fetch', fetch);

    const client = createAIClient(makeSettings());
    const config: AIConfig = { model: 'override-model', temperature: 0.2, maxTokens: 100 };
    await client.completeChat(messages, config);

    const callArgs = fetch.mock.calls[0]!;
    const body = JSON.parse(callArgs[1]!.body as string);
    expect(body.model).toBe('override-model');
    expect(body.temperature).toBe(0.2);
    expect(body.max_tokens).toBe(100);
  });

  it('parses successful response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'The AI said this.' } }],
      }),
    }));

    const client = createAIClient(makeSettings());
    const result = await client.completeChat(messages);
    expect(result).toBe('The AI said this.');
  });

  it('throws on non-2xx with status in message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ error: { message: 'Invalid API key' } }),
    }));

    const client = createAIClient(makeSettings());
    await expect(client.completeChat(messages)).rejects.toThrow(
      'AI API error (401): Invalid API key',
    );
  });

  it('throws on network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network failure')));

    const client = createAIClient(makeSettings());
    await expect(client.completeChat(messages)).rejects.toThrow(
      'AI request failed: Network failure',
    );
  });

  it('throws on malformed response JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        throw new Error('Parse error');
      },
    }));

    const client = createAIClient(makeSettings());
    await expect(client.completeChat(messages)).rejects.toThrow(
      'Failed to parse AI response: Parse error',
    );
  });

  it('throws when response misses choices[0].message.content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [] }),
    }));

    const client = createAIClient(makeSettings());
    await expect(client.completeChat(messages)).rejects.toThrow(
      'AI response missing content',
    );
  });
});
