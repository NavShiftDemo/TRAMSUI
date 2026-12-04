import { create } from 'zustand';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface CacheState {
  entries: Record<string, CacheEntry<unknown>>;
  getOrFetch: <T>(key: string, fetcher: () => Promise<T>, ttlMs?: number) => Promise<T>;
  getCached: <T>(key: string) => T | null;
  setCached: <T>(key: string, data: T, ttlMs?: number) => void;
  invalidate: (prefix?: string) => void;
}

const DEFAULT_TTL_MS = 2 * 60 * 1000;

export const useCacheStore = create<CacheState>((set, get) => ({
  entries: {},

  getCached: <T>(key: string): T | null => {
    const entry = get().entries[key];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      set((state) => {
        const next = { ...state.entries };
        delete next[key];
        return { entries: next };
      });
      return null;
    }
    return entry.data as T;
  },

  setCached: <T>(key: string, data: T, ttlMs = DEFAULT_TTL_MS) => {
    set((state) => ({
      entries: {
        ...state.entries,
        [key]: { data, expiresAt: Date.now() + ttlMs },
      },
    }));
  },

  getOrFetch: async <T>(key: string, fetcher: () => Promise<T>, ttlMs = DEFAULT_TTL_MS): Promise<T> => {
    const existing = get().getCached<T>(key);
    if (existing !== null) {
      return existing;
    }
    const fresh = await fetcher();
    get().setCached(key, fresh, ttlMs);
    return fresh;
  },

  invalidate: (prefix) => {
    if (!prefix) {
      set({ entries: {} });
      return;
    }
    set((state) => {
      const next: Record<string, CacheEntry<unknown>> = {};
      Object.entries(state.entries).forEach(([k, v]) => {
        if (!k.startsWith(prefix)) {
          next[k] = v;
        }
      });
      return { entries: next };
    });
  },
}));
