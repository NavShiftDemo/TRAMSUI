export const APP_NAME = 'TRAMS';
export const APP_FULL_NAME = 'Transport & Machinery Asset Management System';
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

export const API_BASE_URL = (() => {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');

  const origin = import.meta.env.VITE_API_ORIGIN?.trim();
  if (origin) return `${origin.replace(/\/+$/, '')}/api`;

  return '/api';
})();

export const IS_NGROK_API = /ngrok/i.test(API_BASE_URL);
