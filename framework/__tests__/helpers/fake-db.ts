import type { FrameworkDB } from '../../core/profile-schema';

export function createFakeDB(): FrameworkDB {
  const store = new Map<string, unknown>();

  return {
    async save(key: string, value: unknown): Promise<void> {
      store.set(key, JSON.parse(JSON.stringify(value))); // deep clone on save
    },
    async load<T>(key: string): Promise<T | null> {
      const raw = store.get(key);
      if (raw === undefined) return null;
      return JSON.parse(JSON.stringify(raw)) as T; // deep clone on load
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
    async list(prefix: string): Promise<Array<{ key: string; updatedAt: number }>> {
      const results: Array<{ key: string; updatedAt: number }> = [];
      for (const key of store.keys()) {
        if (key.startsWith(prefix)) {
          results.push({ key, updatedAt: Date.now() });
        }
      }
      return results;
    }
  };
}
