import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from '@/components/common';
import { APP_NAME, ROUTES } from '../constants';

export const DriverLayout: React.FC = () => {
  const { user, activeTenantId, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="trams-sidebar-shell bg-slate-950 text-white border-b border-slate-800 px-3 sm:px-6 min-h-[64px] py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-500/25">
            T
          </div>
          <div>
            <div className="font-bold text-sm tracking-wide flex items-center gap-2">
              <span>{APP_NAME}</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                {t('Driver Portal')}
              </span>
            </div>
            <div className="text-xs text-slate-400 truncate max-w-[180px]">
              {user?.tenantName || 'Fleet Operations'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <PreferenceControls variant="glass" />
          <div className="hidden md:block text-right pl-1">
            <div className="text-xs font-semibold text-white">{user?.name || 'Driver'}</div>
            <div className="text-[11px] text-slate-400">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/25 text-xs font-medium hover:bg-rose-600 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('Sign out')}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-6xl mx-auto w-full">
        <Outlet key={activeTenantId ?? 'default'} />
      </main>
    </div>
  );
};

export default DriverLayout;
