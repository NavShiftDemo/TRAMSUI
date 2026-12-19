import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from '@/components/common';
import { APP_NAME, LOGO_SRC, LOGO_WORDMARK_SRC, ROUTES } from '../constants';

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
          <div className="flex items-center gap-2 px-2 py-1 rounded-xl bg-white/[0.06] border border-white/[0.12] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] shrink-0">
            <div className="w-7 h-7 rounded-full bg-white/95 p-0.5 flex items-center justify-center ring-1 ring-white/40 overflow-hidden shrink-0">
              <img
                src={LOGO_SRC}
                alt={`${APP_NAME} ${t('logo')}`}
                className="w-full h-full object-contain rounded-full select-none"
              />
            </div>
            <img
              src={LOGO_WORDMARK_SRC}
              alt={APP_NAME}
              className="h-5 w-auto max-w-[100px] object-contain object-left shrink-0 select-none drop-shadow-[0_1px_6px_rgba(34,211,238,0.28)]"
            />
          </div>
          <div className="min-w-0 flex items-center gap-2">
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
