import axios from 'axios';
import {
  ACTIVE_TENANT_STORAGE_KEY,
  API_BASE_URL,
  IS_NGROK_API,
  LANGUAGE_STORAGE_KEY,
  ROUTES,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../constants';
import { errorLogger } from './errorLogger.service';
import { extractErrorMessage } from '../utils';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(IS_NGROK_API ? { 'ngrok-skip-browser-warning': 'true' } : {}),
  },
  timeout: 45000,
});

api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const skipTenantHeader = Boolean(config.headers && 'X-Skip-Tenant-Header' in config.headers);
    if (skipTenantHeader && config.headers) {
      delete config.headers['X-Skip-Tenant-Header'];
    }
    const activeTenant = localStorage.getItem(ACTIVE_TENANT_STORAGE_KEY);
    const isTenantsEndpoint = Boolean(config.url && /^\/tenants(?:[/?]|$)/i.test(config.url));
    if (!skipTenantHeader && activeTenant !== null && activeTenant !== '' && config.headers) {
      if (!(isTenantsEndpoint && activeTenant === '0')) {
        config.headers['X-Tenant-Id'] = activeTenant;
      }
    }
    const language = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (language && config.headers) {
      config.headers['Accept-Language'] = language;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }

    const status = error.response?.status as number | undefined;
    const reqUrl = error.config?.url as string | undefined;
    const method = (error.config?.method as string | undefined)?.toUpperCase();

    if (status === 401) {
      const isAuthCredentialEndpoint = Boolean(
        reqUrl &&
          (/\/auth\/login(?:[/?]|$)/i.test(reqUrl) ||
            /\/auth\/change-password(?:[/?]|$)/i.test(reqUrl) ||
            /\/auth\/logout(?:[/?]|$)/i.test(reqUrl))
      );

      if (!isAuthCredentialEndpoint) {
        try {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          localStorage.removeItem(USER_STORAGE_KEY);
          localStorage.removeItem(ACTIVE_TENANT_STORAGE_KEY);
        } catch {
          // ignore storage errors in restricted environments
        }

        const currentPath = window.location.pathname;
        if (
          currentPath !== ROUTES.LOGIN &&
          currentPath !== ROUTES.REGISTER &&
          currentPath !== ROUTES.FORGOT_PASSWORD
        ) {
          window.location.href = ROUTES.LOGIN;
        }
      }
    } else if (!status || status >= 500 || status === 408) {
      const friendlyMessage = extractErrorMessage(error, 'API network or server error.');
      const diagnosticSuffix = axios.isAxiosError(error) && error.code ? ` (${error.code}: ${error.message})` : '';
      void errorLogger.logClientError({
        errorMessage: `${friendlyMessage}${diagnosticSuffix}`,
        exceptionType: error.code || (status ? `Http${status}` : 'NetworkError'),
        requestPath: reqUrl || window.location.pathname,
        httpMethod: method,
        statusCode: status,
        source: 'UI-API',
      });
    }

    return Promise.reject(error);
  }
);

export default api;
