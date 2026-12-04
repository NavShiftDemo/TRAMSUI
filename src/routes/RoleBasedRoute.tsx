import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants';

interface RoleBasedRouteProps {
  allowedRoles: string[];
}

export const RoleBasedRoute: React.FC<RoleBasedRouteProps> = ({ allowedRoles }) => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  // Developer and Owner always have administrative visibility; otherwise check case-insensitive intersection.
  const userRoles = user.roles || [];
  const hasPermission =
    userRoles.length === 0 ||
    userRoles.some((ur) => allowedRoles.some((ar) => ar.toLowerCase() === ur.toLowerCase()));

  if (!hasPermission) {
    const isDriverOnly =
      userRoles.length > 0 && userRoles.every((r) => r.toLowerCase() === 'driver');
    return <Navigate to={isDriverOnly ? ROUTES.DRIVER_PORTAL : ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
};

export default RoleBasedRoute;
