export const APP_NAME = 'TRAMS';
export const APP_FULL_NAME = 'Tractor Rental and Accounts Management System';
export const LOGO_SRC = '/assets/trams-logo.webp';
export const LOGO_WORDMARK_SRC = '/assets/trams-wordmark.png';
export const VIDEO_SRC = '/videos/fleet-highway.mp4';
export const POSTER_SRC = '/videos/poster.jpg';

export const ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  DASHBOARD: '/',
  ORGANIZATIONS: '/organizations',
  VEHICLES: '/vehicles',
  IMPLEMENTS: '/implements',
  DRIVERS: '/drivers',
  JOBS: '/jobs',
  MAINTENANCE: '/maintenance',
  EXPENSES: '/expenses',
  FINANCIALS: '/financials',
  REPORTS: '/reports',
  AUDIT_LOGS: '/audit-logs',
  SETTINGS: '/settings',
  DRIVER_PORTAL: '/driver',
} as const;

export const TOKEN_STORAGE_KEY = 'trams_token';
export const USER_STORAGE_KEY = 'trams_user';
export const ERROR_CACHE_KEY = 'trams_cached_error_logs';
export const LANGUAGE_STORAGE_KEY = 'trams_language';
export const THEME_STORAGE_KEY = 'trams_theme';
export const VOICE_LANG_STORAGE_KEY = 'trams_voice_lang';
export const ACTIVE_TENANT_STORAGE_KEY = 'trams_active_tenant_id';

export const UI_TIMING = {
  /** Shared minimum hold & fade duration (ms) for full-screen initial page loader */
  PAGE_LOADER_DURATION_MS: 250,
  /** Unified animation speed multiplier for every CarLoader instance */
  LOADER_SPEED: 1.15,
  /** Unified search debounce (ms) across DataTable and FilterToolbar */
  SEARCH_DEBOUNCE_MS: 160,
} as const;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

function isLoopbackHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return LOOPBACK_HOSTS.has(lower) || lower.endsWith('.localhost');
}

function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/([^:]\/)\/+/g, '$1').replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        return `${trimmed}/api`;
      }
    } catch {
      // Keep raw normalized string if URL parsing fails
    }
  }
  return trimmed;
}

export function isRemoteUnconfiguredApi(): boolean {
  return (
    typeof window !== 'undefined' &&
    !isLoopbackHostname(window.location.hostname) &&
    API_BASE_URL === '/api'
  );
}

function isLoopbackApiUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    return isLoopbackHostname(new URL(url).hostname);
  } catch {
    return false;
  }
}

function resolveLoopbackFallbackPath(url: string): string {
  try {
    const pathname = new URL(url).pathname.replace(/\/+$/, '');
    return pathname && pathname !== '/' ? pathname : '/api';
  } catch {
    return '/api';
  }
}

function shouldProxyLoopbackTarget(url: string): boolean {
  return (
    typeof window !== 'undefined' &&
    isLoopbackApiUrl(url) &&
    !isLoopbackHostname(window.location.hostname)
  );
}

export const API_BASE_URL = (() => {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    const normalized = normalizeApiBaseUrl(configured);
    // Avoid Chromium's loopback Private Network Access block when UI is opened via ngrok/remote host.
    if (shouldProxyLoopbackTarget(normalized)) {
      return resolveLoopbackFallbackPath(normalized);
    }
    return normalized;
  }

  const origin = import.meta.env.VITE_API_ORIGIN?.trim();
  if (origin) {
    if (import.meta.env.DEV) {
      return '/api';
    }
    const normalizedOrigin = normalizeApiBaseUrl(origin);
    const originApiUrl = /\/api$/i.test(normalizedOrigin) ? normalizedOrigin : `${normalizedOrigin}/api`;
    if (shouldProxyLoopbackTarget(originApiUrl)) {
      return '/api';
    }
    return originApiUrl;
  }

  return '/api';
})();

export const IS_NGROK_API =
  /ngrok/i.test(API_BASE_URL) ||
  (typeof window !== 'undefined' &&
    API_BASE_URL.startsWith('/') &&
    /ngrok/i.test(window.location.hostname));

export {
  ALL_THEMES,
  CLASSIC_THEMES,
  DARK_THEMES,
  DEFAULT_THEME,
  SAAS_THEMES,
  VALID_THEMES,
  resolveThemeDefinition,
  type ThemeDefinition,
} from './themes';
