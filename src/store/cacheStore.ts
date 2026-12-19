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
const inFlightRequests = new Map<string, Promise<unknown>>();
let cacheGeneration = 0;

export const useCacheStore = create<CacheState>((set, get) => ({
  entries: {},

  getCached: <T>(key: string): T | null => {
    const entry = get().entries[key];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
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

    const pending = inFlightRequests.get(key) as Promise<T> | undefined;
    if (pending) {
      return pending;
    }

    const reqGen = cacheGeneration;
    const promise = fetcher()
      .then((fresh) => {
        if (reqGen === cacheGeneration) {
          get().setCached(key, fresh, ttlMs);
        }
        return fresh;
      })
      .finally(() => {
        if (inFlightRequests.get(key) === promise) {
          inFlightRequests.delete(key);
        }
      });

    inFlightRequests.set(key, promise);
    return promise;
  },

  invalidate: (prefix) => {
    if (!prefix) {
      cacheGeneration += 1;
      inFlightRequests.clear();
      set({ entries: {} });
      return;
    }
    for (const k of Array.from(inFlightRequests.keys())) {
      if (k.startsWith(prefix)) {
        inFlightRequests.delete(k);
      }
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
