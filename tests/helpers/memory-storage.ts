import type { KeyValueStorage } from '../../src/storage/key-value-storage';

/** In-memory KeyValueStorage used by unit tests. `failWrites` simulates a full or failing quota. */
export class MemoryStorage implements KeyValueStorage {
  readonly data = new Map<string, unknown>();
  failWrites = false;

  getAll(): Promise<Record<string, unknown>> {
    return Promise.resolve(Object.fromEntries(this.data));
  }

  set(entries: Record<string, unknown>): Promise<void> {
    if (this.failWrites) {
      return Promise.reject(new Error('QUOTA_BYTES quota exceeded'));
    }
    for (const [key, value] of Object.entries(entries)) {
      this.data.set(key, structuredClone(value));
    }
    return Promise.resolve();
  }

  remove(keys: readonly string[]): Promise<void> {
    if (this.failWrites) {
      return Promise.reject(new Error('storage unavailable'));
    }
    for (const key of keys) {
      this.data.delete(key);
    }
    return Promise.resolve();
  }
}
