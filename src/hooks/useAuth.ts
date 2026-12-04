import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const {
    user,
    token,
    isAuthenticated,
    hydrating,
    activeTenantId,
    setSession,
    setUser,
    setActiveTenantId,
    hydrateSession,
    logout,
    hasRole,
    isActiveSystemDeveloper,
  } = useAuthStore();
  return {
    user,
    token,
    isAuthenticated,
    hydrating,
    activeTenantId,
    setSession,
    setUser,
    setActiveTenantId,
    hydrateSession,
    logout,
    hasRole,
    isActiveSystemDeveloper,
  };
};
