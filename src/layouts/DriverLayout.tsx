import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from '@/components/common';
import { APP_NAME, LOGO_SRC, ROUTES } from '../constants';

export const DriverLayout: React.FC = () => {
  const { user, activeTenantId, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="trams-sidebar-shell bg-sidebar text-sidebar-text border-b border-sidebar-border px-3 sm:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center ring-1 ring-sidebar-border overflow-hidden shrink-0">
            <img
              src={LOGO_SRC}
              alt={`${APP_NAME} ${t('logo')}`}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="min-w-0 flex items-center gap-2">
            <span className="font-bold text-base tracking-tight text-sidebar-text">{APP_NAME}</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sidebar-active text-sidebar-active-icon border border-sidebar-accent/35 whitespace-nowrap leading-none">
              {t('Driver Portal')}
            </span>
            <span className="hidden sm:inline text-xs text-sidebar-muted truncate max-w-[200px]">
              {user?.tenantName || t('NavShift System')}
            </span>
          </div>
        </div>

        <PreferenceControls
          variant="glass"
          mode="accountMenu"
          onLogout={() => void handleLogout()}
        />
      </header>

      <main className="flex-1 p-3 sm:p-5 md:p-6 max-w-6xl mx-auto w-full min-w-0">
        <Outlet key={activeTenantId ?? 'default'} />
      </main>
    </div>
  );
};

export default DriverLayout;
