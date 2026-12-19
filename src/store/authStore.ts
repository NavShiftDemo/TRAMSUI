import { create } from 'zustand';
import {
  ACTIVE_TENANT_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../constants';
import { AuthUser } from '../types';
import { authService } from '../services/auth.service';
import { useCacheStore } from './cacheStore';

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors in restricted environments
  }
}

function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors in restricted environments
  }
}

function readStoredUser(): AuthUser | null {
  try {
    const raw = safeGetItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function readStoredActiveTenantId(): number | null {
  try {
    const raw = safeGetItem(ACTIVE_TENANT_STORAGE_KEY);
    if (raw === null || raw === '') return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
  } catch {
    return null;
  }
}

function checkIsActiveSystemDeveloper(user: AuthUser | null): boolean {
  if (!user || !user.isSystemUser || user.isActive === false) return false;
  const roles = user.roles || [];
  return roles.some((r) => r.toLowerCase() === 'developer');
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  hydrating: boolean;
  activeTenantId: number | null;
  setSession: (token: string, user: AuthUser) => void;
  setUser: (user: AuthUser | null) => void;
  setActiveTenantId: (tenantId: number | null) => void;
  hydrateSession: () => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: string[]) => boolean;
  isActiveSystemDeveloper: () => boolean;
}

const initialToken = safeGetItem(TOKEN_STORAGE_KEY);
const initialUser = readStoredUser();
const initialActiveTenant = checkIsActiveSystemDeveloper(initialUser) ? readStoredActiveTenantId() : null;
if (!checkIsActiveSystemDeveloper(initialUser)) {
  safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialUser,
  token: initialToken,
  isAuthenticated: Boolean(initialToken),
  hydrating: false,
  activeTenantId: initialActiveTenant,

  setSession: (token, user) => {
    safeSetItem(TOKEN_STORAGE_KEY, token);
    safeSetItem(USER_STORAGE_KEY, JSON.stringify(user));
    useCacheStore.getState().invalidate();
    const canSwitch = checkIsActiveSystemDeveloper(user);
    if (!canSwitch) {
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
    }
    set({
      token,
      user,
      isAuthenticated: true,
      activeTenantId: canSwitch ? get().activeTenantId : null,
    });
  },

  setUser: (user) => {
    if (user) {
      safeSetItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      safeRemoveItem(USER_STORAGE_KEY);
    }
    const canSwitch = checkIsActiveSystemDeveloper(user);
    if (!canSwitch) {
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
    }
    set({
      user,
      isAuthenticated: Boolean(user && get().token),
      activeTenantId: canSwitch ? get().activeTenantId : null,
    });
  },

  setActiveTenantId: (tenantId) => {
    if (!get().isActiveSystemDeveloper()) {
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
      set({ activeTenantId: null });
      return;
    }

    if (tenantId === null) {
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
    } else {
      safeSetItem(ACTIVE_TENANT_STORAGE_KEY, String(tenantId));
    }
    useCacheStore.getState().invalidate();
    set({ activeTenantId: tenantId });
  },

  hydrateSession: async () => {
    const token = safeGetItem(TOKEN_STORAGE_KEY);
    if (!token) {
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
      set({ user: null, token: null, isAuthenticated: false, hydrating: false, activeTenantId: null });
      return;
    }

    set({ hydrating: true });
    try {
      const res = await authService.getCurrentUser();
      if (res.success && res.data) {
        safeSetItem(USER_STORAGE_KEY, JSON.stringify(res.data));
        const canSwitch = checkIsActiveSystemDeveloper(res.data);
        if (!canSwitch) {
          safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
        }
        set({
          user: res.data,
          token,
          isAuthenticated: true,
          hydrating: false,
          activeTenantId: canSwitch ? get().activeTenantId : null,
        });
      } else {
        throw new Error('Failed to load profile');
      }
    } catch {
      safeRemoveItem(TOKEN_STORAGE_KEY);
      safeRemoveItem(USER_STORAGE_KEY);
      safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
      set({ user: null, token: null, isAuthenticated: false, hydrating: false, activeTenantId: null });
    }
  },

  logout: async () => {
    await authService.logout();
    safeRemoveItem(TOKEN_STORAGE_KEY);
    safeRemoveItem(USER_STORAGE_KEY);
    safeRemoveItem(ACTIVE_TENANT_STORAGE_KEY);
    useCacheStore.getState().invalidate();
    set({ user: null, token: null, isAuthenticated: false, activeTenantId: null });
  },

  hasRole: (...roles) => {
    const userRoles = get().user?.roles || [];
    return roles.some((r) => userRoles.some((ur) => ur.toLowerCase() === r.toLowerCase()));
  },

  isActiveSystemDeveloper: () => checkIsActiveSystemDeveloper(get().user),
}));
