import axios from 'axios';
import { ERROR_CACHE_KEY, TOKEN_STORAGE_KEY } from '../constants';
import { CachedClientError } from '../types';

const MAX_CACHED_ERRORS = 50;
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Dedicated lightweight axios client without interceptors to avoid recursive error logging loops.
const logClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(BASE_URL.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
  },
  timeout: 6000,
});

let lastFingerprint = '';
let lastLoggedAt = 0;

function readQueue(): CachedClientError[] {
  try {
    const raw = localStorage.getItem(ERROR_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: CachedClientError[]): void {
  try {
    localStorage.setItem(ERROR_CACHE_KEY, JSON.stringify(items.slice(-MAX_CACHED_ERRORS)));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

async function sendToBackend(entry: CachedClientError): Promise<boolean> {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    await logClient.post(
      '/system/error-logs/client',
      {
        requestPath: entry.requestPath,
        httpMethod: entry.httpMethod,
        statusCode: entry.statusCode,
        errorMessage: entry.errorMessage,
        exceptionType: entry.exceptionType,
        stackTrace: entry.stackTrace,
        source: entry.source,
      },
      {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }
    );
    return true;
  } catch {
    return false;
  }
}

export const errorLogger = {
  getCachedErrors(): CachedClientError[] {
    return readQueue().slice().reverse();
  },

  clearCachedErrors(): void {
    localStorage.removeItem(ERROR_CACHE_KEY);
  },

  async logClientError(payload: {
    errorMessage: string;
    exceptionType?: string;
    stackTrace?: string;
    requestPath?: string;
    httpMethod?: string;
    statusCode?: number;
    source?: string;
  }): Promise<void> {
    if (!payload.errorMessage) return;

    // Prevent error storm / duplicate flood within 1.5s
    const fingerprint = `${payload.source || 'UI'}|${payload.requestPath || ''}|${payload.errorMessage}`;
    const now = Date.now();
    if (fingerprint === lastFingerprint && now - lastLoggedAt < 1500) {
      return;
    }
    lastFingerprint = fingerprint;
    lastLoggedAt = now;

    // Never log calls to the error logger endpoint itself
    if (payload.requestPath?.includes('/system/error-logs/client')) {
      return;
    }

    const entry: CachedClientError = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      requestPath: payload.requestPath || window.location.pathname,
      httpMethod: payload.httpMethod,
      statusCode: payload.statusCode,
      errorMessage: payload.errorMessage.slice(0, 1500),
      exceptionType: payload.exceptionType,
      stackTrace: payload.stackTrace?.slice(0, 4000),
      source: payload.source || 'UI',
      occurredAt: new Date(now).toISOString(),
      synced: false,
    };

    const queue = readQueue();
    queue.push(entry);
    writeQueue(queue);

    const ok = await sendToBackend(entry);
    if (ok) {
      const updated = readQueue().map((item) =>
        item.id === entry.id ? { ...item, synced: true } : item
      );
      writeQueue(updated);
    }
  },

  async flushPendingErrors(): Promise<number> {
    const queue = readQueue();
    const unsynced = queue.filter((q) => !q.synced);
    if (unsynced.length === 0) return 0;

    let syncedCount = 0;
    const syncedIds = new Set<string>();

    for (const item of unsynced) {
      const ok = await sendToBackend(item);
      if (ok) {
        syncedIds.add(item.id);
        syncedCount++;
      } else {
        break; // Backend still unreachable; keep remaining cached cleanly
      }
    }

    if (syncedIds.size > 0) {
      const updated = queue.map((q) => (syncedIds.has(q.id) ? { ...q, synced: true } : q));
      writeQueue(updated);
    }

    return syncedCount;
  },

  initGlobalHandlers(): void {
    window.addEventListener('error', (event) => {
      void errorLogger.logClientError({
        errorMessage: event.message || 'Uncaught runtime script error',
        exceptionType: 'WindowError',
        stackTrace: event.error?.stack || `${event.filename}:${event.lineno}:${event.colno}`,
        requestPath: window.location.pathname,
        source: 'UI-Window',
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const msg = reason instanceof Error ? reason.message : String(reason || 'Unhandled Promise Rejection');
      void errorLogger.logClientError({
        errorMessage: msg,
        exceptionType: reason instanceof Error ? reason.name : 'UnhandledRejection',
        stackTrace: reason instanceof Error ? reason.stack : undefined,
        requestPath: window.location.pathname,
        source: 'UI-Promise',
      });
    });

    window.addEventListener('online', () => {
      void errorLogger.flushPendingErrors();
    });

    void errorLogger.flushPendingErrors();
  },
};
