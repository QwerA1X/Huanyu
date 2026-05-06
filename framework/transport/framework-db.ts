// ============================================================================
// Lu_One AI Interaction Framework — FrameworkDB (Phase 2A)
// Real IndexedDB implementation of the FrameworkDB interface.
// Separate from legacy services/dbService.ts (WuxiaGameDB).
// ============================================================================

import type { FrameworkDB } from '../core/profile-schema';

const DB_NAME = 'LuOneFrameworkDB';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

interface StoredRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

// ============================================================================
// Helpers
// ============================================================================

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function txComplete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaction failed'));
  });
}

// ============================================================================
// Public API
// ============================================================================

export function createFrameworkDB(): FrameworkDB {
  let dbPromise: Promise<IDBDatabase> | null = null;

  function getDB(): Promise<IDBDatabase> {
    if (!dbPromise) {
      dbPromise = openDB();
    }
    return dbPromise;
  }

  return {
    async save(key: string, value: unknown): Promise<void> {
      const db = await getDB();
      const record: StoredRecord = {
        key,
        value,
        updatedAt: Date.now(),
      };
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      await promisify(store.put(record));
      await txComplete(tx);
    },

    async load<T>(key: string): Promise<T | null> {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const record = await promisify(store.get(key)) as StoredRecord | undefined;
      if (!record) return null;
      return record.value as T;
    },

    async delete(key: string): Promise<void> {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      await promisify(store.delete(key));
      await txComplete(tx);
    },

    async list(prefix: string): Promise<Array<{ key: string; updatedAt: number }>> {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const all = await promisify(store.getAll()) as StoredRecord[];
      return all
        .filter((r) => r.key.startsWith(prefix))
        .map((r) => ({ key: r.key, updatedAt: r.updatedAt }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },
  };
}
