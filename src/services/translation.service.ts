import api from './api';
import { ApiResponse, AppLanguage, TranslateBatchResponse } from '../types';

const STORAGE_CACHE_KEY = 'trams_i18n_dynamic_cache_v2';
const MAX_CACHE_ENTRIES = 1600;
const RETRY_COOLDOWN_MS = 60_000;

type Listener = () => void;

const memoryCache = new Map<string, string>();
const inFlight = new Set<string>();
const failedRetryAfter = new Map<string, number>();
const pendingByLang = new Map<AppLanguage, Set<string>>();
const listeners = new Set<Listener>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let cacheLoaded = false;

function makeKey(lang: AppLanguage, text: string): string {
  return `${lang}::${text}`;
}

function loadStorageCache(): void {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        memoryCache.set(k, v);
      }
    });
  } catch {
    // Ignore storage read failures cleanly
  }
}

function persistStorageCache(): void {
  try {
    const entries = Array.from(memoryCache.entries());
    const trimmed =
      entries.length > MAX_CACHE_ENTRIES
        ? entries.slice(entries.length - MAX_CACHE_ENTRIES)
        : entries;
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Ignore quota errors
  }
}

function notifyListeners(): void {
  listeners.forEach((fn) => fn());
}

export function needsDynamicTranslation(text: string, targetLanguage: AppLanguage): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (/^[\d\s.,:%₹$+\-/()[\]#*]+$/.test(trimmed)) return false;
  if (/^[A-Z0-9_-]{3,24}$/i.test(trimmed) && /\d/.test(trimmed) && !/\s/.test(trimmed)) return false;
  if (trimmed.includes('@') && !trimmed.includes(' ')) return false;
  if (/^(JOB-|http:\/\/|https:\/\/)/i.test(trimmed)) return false;

  // If targeting English, only translate text that contains non-ASCII characters (e.g., Tamil or Hindi entered values)
  if (targetLanguage === 'en') {
    return /[^\u0000-\u007F]/.test(trimmed);
  }

  // Avoid re-translating text already rendered in Tamil or Hindi (e.g., double t() calls)
  if (targetLanguage === 'ta' && /[\u0B80-\u0BFF]/.test(trimmed) && !/[A-Za-z]/.test(trimmed)) {
    return false;
  }
  if (targetLanguage === 'hi' && /[\u0900-\u097F]/.test(trimmed) && !/[A-Za-z]/.test(trimmed)) {
    return false;
  }

  return true;
}

async function flushQueue(): Promise<void> {
  flushTimer = null;
  const batches = Array.from(pendingByLang.entries());
  pendingByLang.clear();

  await Promise.all(
    batches.map(async ([targetLanguage, textsSet]) => {
      const allTexts = Array.from(textsSet);
      if (allTexts.length === 0) return;

      for (let i = 0; i < allTexts.length; i += 80) {
        const chunk = allTexts.slice(i, i + 80);
        chunk.forEach((t) => inFlight.add(makeKey(targetLanguage, t)));

        try {
          const res = await api.post<ApiResponse<TranslateBatchResponse>>('/system/translate', {
            targetLanguage,
            sourceLanguage: 'auto',
            texts: chunk,
          });
          const map = res.data?.data?.translations ?? {};
          let updated = false;
          Object.entries(map).forEach(([source, translated]) => {
            if (typeof translated === 'string' && translated.trim()) {
              const trimmed = translated.trim();
              const isIdentityFallback = trimmed === source.trim() && /[A-Za-z]/.test(source) && targetLanguage !== 'en';
              if (!isIdentityFallback) {
                memoryCache.set(makeKey(targetLanguage, source), trimmed);
                failedRetryAfter.delete(makeKey(targetLanguage, source));
                updated = true;
              } else {
                failedRetryAfter.set(makeKey(targetLanguage, source), Date.now() + RETRY_COOLDOWN_MS);
              }
            }
          });

          chunk.forEach((source) => {
            const key = makeKey(targetLanguage, source);
            if (!memoryCache.has(key)) {
              failedRetryAfter.set(key, Date.now() + RETRY_COOLDOWN_MS);
            }
          });

          if (updated) {
            persistStorageCache();
            notifyListeners();
          }
        } catch {
          const until = Date.now() + RETRY_COOLDOWN_MS;
          chunk.forEach((source) => failedRetryAfter.set(makeKey(targetLanguage, source), until));
        } finally {
          chunk.forEach((t) => inFlight.delete(makeKey(targetLanguage, t)));
        }
      }
    })
  );
}

export const translationService = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getCached(text: string, targetLanguage: AppLanguage): string | undefined {
    loadStorageCache();
    return memoryCache.get(makeKey(targetLanguage, text.trim()));
  },

  enqueue(texts: string[], targetLanguage: AppLanguage): void {
    loadStorageCache();
    let queuedAny = false;

    texts.forEach((raw) => {
      const trimmed = raw?.trim();
      if (!trimmed || !needsDynamicTranslation(trimmed, targetLanguage)) return;
      const key = makeKey(targetLanguage, trimmed);
      const retryUntil = failedRetryAfter.get(key);
      if (retryUntil && Date.now() < retryUntil) return;
      if (memoryCache.has(key) || inFlight.has(key)) return;

      let set = pendingByLang.get(targetLanguage);
      if (!set) {
        set = new Set<string>();
        pendingByLang.set(targetLanguage, set);
      }
      set.add(trimmed);
      queuedAny = true;
    });

    if (queuedAny && flushTimer === null) {
      flushTimer = setTimeout(() => {
        void flushQueue();
      }, 45);
    }
  },
};
