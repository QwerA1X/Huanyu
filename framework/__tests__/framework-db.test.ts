import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createFrameworkDB } from '../transport/framework-db';
import { installFakeIndexedDB, uninstallFakeIndexedDB } from './helpers/fake-indexeddb';
import type { FrameworkDB } from '../core/profile-schema';

describe('FrameworkDB (IndexedDB)', () => {
  let db: FrameworkDB;

  beforeEach(() => {
    installFakeIndexedDB();
    db = createFrameworkDB();
  });

  afterEach(() => {
    uninstallFakeIndexedDB();
  });

  it('save() and load() round-trip', async () => {
    await db.save('session:test-1', { id: 'test-1', name: 'test' });
    const result = await db.load<{ id: string; name: string }>('session:test-1');
    expect(result).toEqual({ id: 'test-1', name: 'test' });
  });

  it('load() returns null for missing key', async () => {
    const result = await db.load('session:nonexistent');
    expect(result).toBeNull();
  });

  it('delete() removes key', async () => {
    await db.save('session:test-2', { data: 'hello' });
    await db.delete('session:test-2');
    const result = await db.load('session:test-2');
    expect(result).toBeNull();
  });

  it('list() returns matching keys with updatedAt', async () => {
    await db.save('session:a', { id: 'a' });
    await db.save('session:b', { id: 'b' });
    await db.save('profile:main', { name: 'main' });

    const sessions = await db.list('session:');
    expect(sessions).toHaveLength(2);
    expect(sessions.map((s) => s.key).sort()).toEqual(['session:a', 'session:b']);
    sessions.forEach((s) => {
      expect(typeof s.updatedAt).toBe('number');
    });
  });

  it('list() returns empty for non-matching prefix', async () => {
    await db.save('session:a', { id: 'a' });
    const results = await db.list('profile:');
    expect(results).toHaveLength(0);
  });

  it('list() sorts by updatedAt descending', async () => {
    await db.save('session:first', { n: 1 });
    // Small delay to ensure different timestamps
    await new Promise((r) => setTimeout(r, 5));
    await db.save('session:second', { n: 2 });

    const results = await db.list('session:');
    expect(results).toHaveLength(2);
    expect(results[0]!.key).toBe('session:second');
    expect(results[1]!.key).toBe('session:first');
  });

  it('handles multiple save/load round-trips', async () => {
    for (let i = 0; i < 10; i++) {
      await db.save(`session:multi-${i}`, { index: i });
    }
    for (let i = 0; i < 10; i++) {
      const result = await db.load<{ index: number }>(`session:multi-${i}`);
      expect(result).toEqual({ index: i });
    }
  });

  it('handles empty string values', async () => {
    await db.save('session:empty', '');
    const result = await db.load<string>('session:empty');
    expect(result).toBe('');
  });

  it('handles large objects', async () => {
    const large = { data: Array.from({ length: 1000 }, (_, i) => i) };
    await db.save('session:large', large);
    const result = await db.load<typeof large>('session:large');
    expect(result).toEqual(large);
  });

  it('overwrites existing key on save', async () => {
    await db.save('session:overwrite', { v: 1 });
    await db.save('session:overwrite', { v: 2 });
    const result = await db.load<{ v: number }>('session:overwrite');
    expect(result).toEqual({ v: 2 });
  });
});
