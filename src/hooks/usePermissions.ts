import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ROUTES } from '@/constants';
import { AllowedMenu, AuthUser } from '@/types';
import { useAuth } from './useAuth';

export type PermissionActionName = 'View' | 'Create' | 'Edit' | 'Delete';

export interface RouteMenuEntry {
  path: string;
  menuKeys: string[];
  systemOnly?: boolean;
}

export const WORKSPACE_ROUTE_MENUS: RouteMenuEntry[] = [
  { path: ROUTES.DASHBOARD, menuKeys: ['dashboard'] },
  { path: ROUTES.ORGANIZATIONS, menuKeys: ['organizations'], systemOnly: true },
  {
    path: ROUTES.VEHICLES,
    menuKeys: ['vehicles', 'vehicle_categories', 'vehicle_types', 'vehicle_brands', 'fuel_types'],
  },
  { path: ROUTES.IMPLEMENTS, menuKeys: ['implements', 'implementation_masters'] },
  { path: ROUTES.DRIVERS, menuKeys: ['drivers'] },
  { path: ROUTES.JOBS, menuKeys: ['jobs', 'waiting_charges', 'rate_cards', 'job_payments'] },
  { path: ROUTES.MAINTENANCE, menuKeys: ['maintenance', 'maintenance_types'] },
  { path: ROUTES.EXPENSES, menuKeys: ['expenses', 'expense_categories'] },
  { path: ROUTES.FINANCIALS, menuKeys: ['financials', 'salary_configs', 'bank_accounts'] },
  {
    path: ROUTES.REPORTS,
    menuKeys: ['reports', 'vehicle_utilization_report', 'driver_payroll_report'],
  },
  {
    path: ROUTES.AUDIT_LOGS,
    menuKeys: ['audit_logs', 'data_audits', 'client_error_cache', 'login_history', 'table_catalog'],
  },
  {
    path: ROUTES.SETTINGS,
    menuKeys: [
      'settings',
      'roles',
      'user_roles',
      'role_permissions',
      'menus',
      'actions',
      'menu_actions',
    ],
  },
];

export function isUserFullAccess(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  if (user.isSystemUser) return true;
  return (user.roles || []).some((r) => r.toLowerCase() === 'developer');
}

export function buildAllowedMenuMap(allowedMenus?: AllowedMenu[] | null): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  (allowedMenus || []).forEach((m) => {
    const key = m.menuKey.trim().toLowerCase();
    const actionSet = new Set((m.actions || []).map((a) => a.trim().toLowerCase()));
    if (actionSet.size > 0) {
      map.set(key, actionSet);
    }
  });
  return map;
}

export function getFirstAccessibleWorkspaceRoute(user: AuthUser | null | undefined): string | null {
  if (!user) return null;
  const fullAccess = isUserFullAccess(user);
  if (fullAccess) return ROUTES.DASHBOARD;

  const menuMap = buildAllowedMenuMap(user.allowedMenus);
  for (const entry of WORKSPACE_ROUTE_MENUS) {
    if (entry.systemOnly) continue;
    if (entry.menuKeys.some((k) => menuMap.has(k.toLowerCase()))) {
      return entry.path;
    }
  }
  return null;
}

export function getLandingRouteForUser(user: AuthUser | null | undefined): string {
  if (!user) return ROUTES.LOGIN;
  if (isUserFullAccess(user)) return ROUTES.DASHBOARD;

  const roles = user.roles || [];
  const isDriverOnly = roles.length > 0 && roles.every((r) => r.toLowerCase() === 'driver');
  if (isDriverOnly) {
    const firstWorkspace = getFirstAccessibleWorkspaceRoute(user);
    return firstWorkspace ?? ROUTES.DRIVER_PORTAL;
  }

  return getFirstAccessibleWorkspaceRoute(user) ?? ROUTES.DASHBOARD;
}

export const usePermissions = () => {
  const { user } = useAuth();

  const isFullAccess = useMemo(() => isUserFullAccess(user), [user]);
  const menuActionMap = useMemo(() => buildAllowedMenuMap(user?.allowedMenus), [user?.allowedMenus]);

  const canViewMenu = useCallback(
    (menuKey: string): boolean => {
      if (isFullAccess) return true;
      return menuActionMap.has(menuKey.trim().toLowerCase());
    },
    [isFullAccess, menuActionMap]
  );

  const canAccessAny = useCallback(
    (menuKeys: string[]): boolean => {
      if (isFullAccess) return true;
      return menuKeys.some((k) => menuActionMap.has(k.trim().toLowerCase()));
    },
    [isFullAccess, menuActionMap]
  );

  const canAction = useCallback(
    (menuKey: string, action: PermissionActionName): boolean => {
      if (isFullAccess) return true;
      const set = menuActionMap.get(menuKey.trim().toLowerCase());
      return Boolean(set?.has(action.toLowerCase()));
    },
    [isFullAccess, menuActionMap]
  );

  const firstAccessibleRoute = useMemo(() => getFirstAccessibleWorkspaceRoute(user), [user]);

  return {
    isFullAccess,
    allowedMenus: user?.allowedMenus || [],
    canViewMenu,
    canAccessAny,
    canAction,
    firstAccessibleRoute,
  };
};

export interface PermittedTabDef {
  key: string;
  label: string;
  menuKey: string;
  systemOnly?: boolean;
  count?: number;
  icon?: ReactNode;
}

export const usePermittedTabs = (definitions: PermittedTabDef[]) => {
  const { isFullAccess, canViewMenu } = usePermissions();

  const visibleTabs = useMemo(
    () =>
      definitions
        .filter((d) => (!d.systemOnly || isFullAccess) && canViewMenu(d.menuKey))
        .map(({ key, label, count, icon }) => ({
          key,
          label,
          ...(count !== undefined ? { count } : {}),
          ...(icon ? { icon } : {}),
        })),
    [definitions, isFullAccess, canViewMenu]
  );

  const [tab, setTab] = useState<string>(() => visibleTabs[0]?.key || definitions[0]?.key || '');

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.key === tab)) {
      setTab(visibleTabs[0].key);
    }
  }, [visibleTabs, tab]);

  return { tab, setTab, visibleTabs };
};
