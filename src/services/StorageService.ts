/**
 * Async key-value persistence. The interface is async so the IndexedDB
 * implementation (Milestone 5) can drop in without changing callers.
 *
 * Current implementations:
 *  - LocalStorageService: small JSON values in localStorage (MVP)
 *  - MemoryStorageService: fallback when browser storage is unavailable
 */
export interface StorageService {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

export class MemoryStorageService implements StorageService {
  private data = new Map<string, string>();

  async get<T>(key: string): Promise<T | undefined> {
    const raw = this.data.get(key);
    return raw === undefined ? undefined : (JSON.parse(raw) as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.data.set(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }
}

const PREFIX = "sortsip:";

export class LocalStorageService implements StorageService {
  async get<T>(key: string): Promise<T | undefined> {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? undefined : (JSON.parse(raw) as T);
    } catch {
      return undefined;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* quota / private mode — the game keeps working in memory */
    }
  }

  async remove(key: string): Promise<void> {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  }
}

/** Picks the best available storage, falling back to memory. */
export function createStorage(): StorageService {
  try {
    const probe = `${PREFIX}probe`;
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return new LocalStorageService();
  } catch {
    return new MemoryStorageService();
  }
}
