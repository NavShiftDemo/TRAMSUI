import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { usePermissions, isUserFullAccess, getFirstAccessibleWorkspaceRoute } from '../hooks/usePermissions';
import { ROUTES } from '../constants';

interface RoleBasedRouteProps {
  allowedRoles: string[];
  allowAnyPermittedMenu?: boolean;
}

export const RoleBasedRoute: React.FC<RoleBasedRouteProps> = ({
  allowedRoles,
  allowAnyPermittedMenu = false,
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useTranslation();

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const fullAccess = isUserFullAccess(user);
  const userRoles = user.roles || [];
  const hasRoleMatch =
    fullAccess ||
    userRoles.length === 0 ||
    userRoles.some((ur) => allowedRoles.some((ar) => ar.toLowerCase() === ur.toLowerCase()));

  const firstWorkspace = getFirstAccessibleWorkspaceRoute(user);

  if (allowAnyPermittedMenu) {
    const isDriverOnly =
      !fullAccess && userRoles.length > 0 && userRoles.every((r) => r.toLowerCase() === 'driver');

    if (isDriverOnly && !firstWorkspace) {
      return <Navigate to={ROUTES.DRIVER_PORTAL} replace />;
    }

    if (!fullAccess && !firstWorkspace && !hasRoleMatch) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-canvas p-4 sm:p-6">
          <div className="max-w-md w-full rounded-xl border border-line bg-surface p-6 text-center space-y-3 shadow-card">
            <h2 className="text-base font-semibold text-heading">{t('No Menu Permissions Assigned')}</h2>
            <p className="text-xs text-secondary leading-relaxed">
              {t('Your account role does not have any active menu permissions yet. Contact your administrator to assign access rights.')}
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-accent text-accent-ink hover:opacity-90 transition"
            >
              {t('Sign Out')}
            </button>
          </div>
        </div>
      );
    }

    return <Outlet />;
  }

  if (!hasRoleMatch && !firstWorkspace) {
    const isDriverOnly =
      userRoles.length > 0 && userRoles.every((r) => r.toLowerCase() === 'driver');
    return <Navigate to={isDriverOnly ? ROUTES.DRIVER_PORTAL : ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
};

interface MenuRouteGuardProps {
  menuKeys: string[];
  systemOnly?: boolean;
  children: React.ReactNode;
}

export const MenuRouteGuard: React.FC<MenuRouteGuardProps> = ({
  menuKeys,
  systemOnly = false,
  children,
}) => {
  const { isFullAccess, canAccessAny, firstAccessibleRoute } = usePermissions();
  const { t } = useTranslation();

  if (isFullAccess || (!systemOnly && canAccessAny(menuKeys))) {
    return <>{children}</>;
  }

  if (firstAccessibleRoute) {
    return <Navigate to={firstAccessibleRoute} replace />;
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-6 text-center space-y-2 shadow-card">
      <h2 className="text-sm font-semibold text-heading">{t('Access Restricted')}</h2>
      <p className="text-xs text-secondary">
        {t('Your role does not have permission to view this menu.')}
      </p>
    </div>
  );
};

export default RoleBasedRoute;
