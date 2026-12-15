/** Minimal async key-value contract. Real implementation wraps chrome.storage.local. */
export interface KeyValueStorage {
  getAll(): Promise<Record<string, unknown>>;
  set(entries: Record<string, unknown>): Promise<void>;
  remove(keys: readonly string[]): Promise<void>;
}

export function createChromeLocalStorage(): KeyValueStorage {
  return {
    getAll: async () => chrome.storage.local.get(null),
    set: async (entries) => {
      await chrome.storage.local.set(entries);
    },
    remove: async (keys) => {
      await chrome.storage.local.remove([...keys]);
    },
  };
}
