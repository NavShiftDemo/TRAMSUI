import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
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
      <header className="trams-sidebar-shell bg-sidebar text-sidebar-text border-b border-sidebar-border px-3 sm:px-6 min-h-[60px] py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white p-0.5 flex items-center justify-center shadow-sm ring-1 ring-[#30342C] overflow-hidden shrink-0">
            <img
              src={LOGO_SRC}
              alt={`${APP_NAME} ${t('logo')}`}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm tracking-wide flex flex-wrap items-center gap-1.5 sm:gap-2 text-white">
              <span>{APP_NAME}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/35 whitespace-nowrap">
                {t('Driver Portal')}
              </span>
            </div>
            <div className="text-xs text-sidebar-muted truncate max-w-[180px] sm:max-w-[260px]">
              {user?.tenantName || t('Fleet Operations')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-sm max-w-full min-w-0">
          <PreferenceControls variant="glass" />
          <div className="hidden md:block text-right pl-1 max-w-[160px]">
            <div className="text-xs font-semibold text-white truncate">{user?.name || t('Driver')}</div>
            <div className="text-[11px] text-sidebar-muted truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center justify-center min-h-[36px] gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/25 text-xs font-medium hover:bg-rose-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{t('Sign out')}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-3 sm:p-5 md:p-6 max-w-6xl mx-auto w-full min-w-0">
        <Outlet key={activeTenantId ?? 'default'} />
      </main>
    </div>
  );
};

export default DriverLayout;
