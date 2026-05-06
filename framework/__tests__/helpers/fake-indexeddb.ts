// Minimal IndexedDB shim for Node test environment.
// Implements just enough of the IndexedDB API to test createFrameworkDB().

interface StoredRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

class FakeIDBRequest<T = unknown> {
  result: T | undefined;
  error: Error | null = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;
  _source: unknown;

  constructor(source: unknown) {
    this._source = source;
  }

  _resolve(result: T): void {
    this.result = result;
    if (this.onsuccess) this.onsuccess();
  }

  _fail(error: Error): void {
    this.error = error;
    if (this.onerror) this.onerror();
  }
}

class FakeObjectStore {
  _records: Map<string, StoredRecord>;

  constructor(records: Map<string, StoredRecord>) {
    this._records = records;
  }

  put(record: StoredRecord): FakeIDBRequest<string> {
    const req = new FakeIDBRequest<string>(this);
    this._records.set(record.key, structuredClone(record));
    queueMicrotask(() => req._resolve(record.key));
    return req as unknown as FakeIDBRequest<string>;
  }

  get(key: string): FakeIDBRequest<StoredRecord | undefined> {
    const req = new FakeIDBRequest<StoredRecord | undefined>(this);
    const record = this._records.get(key);
    queueMicrotask(() => req._resolve(record ? structuredClone(record) : undefined));
    return req as unknown as FakeIDBRequest<StoredRecord | undefined>;
  }

  delete(key: string): FakeIDBRequest<undefined> {
    const req = new FakeIDBRequest<undefined>(this);
    this._records.delete(key);
    queueMicrotask(() => req._resolve(undefined));
    return req as unknown as FakeIDBRequest<undefined>;
  }

  getAll(): FakeIDBRequest<StoredRecord[]> {
    const req = new FakeIDBRequest<StoredRecord[]>(this);
    const all = Array.from(this._records.values()).map((r) => structuredClone(r));
    queueMicrotask(() => req._resolve(all));
    return req as unknown as FakeIDBRequest<StoredRecord[]>;
  }

  createIndex(_name: string, _keyPath: string): void {
    // no-op: we filter/sort in list() directly
  }
}

class FakeTransaction {
  _store: FakeObjectStore;
  oncomplete: (() => void) | null = null;
  onerror: (() => void) | null = null;
  error: Error | null = null;

  constructor(store: FakeObjectStore) {
    this._store = store;
    // Use setTimeout instead of queueMicrotask so oncomplete can be set
    // by txComplete() after all synchronous code and microtasks finish.
    setTimeout(() => {
      if (this.oncomplete) this.oncomplete();
    }, 0);
  }

  objectStore(_name: string): FakeObjectStore {
    return this._store;
  }
}

class FakeDatabase {
  _records: Map<string, StoredRecord>;
  objectStoreNames = { contains: () => false } as unknown as DOMStringList;

  constructor(records: Map<string, StoredRecord>) {
    this._records = records;
  }

  createObjectStore(_name: string, _options?: IDBObjectStoreParameters): FakeObjectStore {
    return new FakeObjectStore(this._records);
  }

  transaction(_name: string, _mode?: IDBTransactionMode): FakeTransaction {
    const store = new FakeObjectStore(this._records);
    return new FakeTransaction(store);
  }
}

class FakeOpenRequest {
  result: FakeDatabase | undefined;
  error: Error | null = null;
  onupgradeneeded: ((event: { target: FakeOpenRequest }) => void) | null = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(records: Map<string, StoredRecord>) {
    const db = new FakeDatabase(records);
    this.result = db;
    queueMicrotask(() => {
      try {
        if (this.onupgradeneeded) {
          this.onupgradeneeded({ target: this });
        }
        if (this.onsuccess) this.onsuccess();
      } catch (_e) {
        // Error surfacing through onerror would require framework-db.ts to set
        // onerror before onupgradeneeded fires, which queueMicrotask guarantees.
      }
    });
  }
}

export interface FakeIndexedDB {
  _records: Map<string, StoredRecord>;
}

export function installFakeIndexedDB(): FakeIndexedDB {
  const records = new Map<string, StoredRecord>();

  (globalThis as Record<string, unknown>).indexedDB = {
    open(_name: string, _version?: number): FakeOpenRequest {
      return new FakeOpenRequest(records);
    },
  };

  return { _records: records };
}

export function uninstallFakeIndexedDB(): void {
  delete (globalThis as Record<string, unknown>).indexedDB;
}
