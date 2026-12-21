import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { APP_NAME, LOGO_SRC, ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from './PreferenceControls';

export const Navbar: React.FC = () => {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  const links = [
    { label: 'Sign In', to: ROUTES.LOGIN },
    { label: 'Reset Password', to: ROUTES.FORGOT_PASSWORD },
  ];

  return (
    <header className="w-full flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 sm:gap-4">
      <Link
        to={ROUTES.LOGIN}
        className="flex items-center gap-2.5 self-start bg-sidebar-surface border border-sidebar-border rounded-xl px-3.5 py-2 text-sidebar-text hover:bg-sidebar-hover transition max-w-full"
      >
        <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center ring-1 ring-sidebar-border overflow-hidden shrink-0">
          <img
            src={LOGO_SRC}
            alt={`${APP_NAME} ${t('logo')}`}
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold tracking-tight text-sm block text-sidebar-text">{APP_NAME}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-sidebar-active-icon shrink-0" aria-hidden="true" />
          </div>
          <span className="text-[11px] text-sidebar-muted block truncate">
            {t('NavShift System')}
          </span>
        </div>
      </Link>

      <nav
        aria-label={t('Authentication navigation')}
        className="w-full sm:w-fit sm:self-start xl:self-auto flex flex-wrap items-center justify-between md:justify-end gap-1.5 bg-sidebar-surface border border-sidebar-border rounded-xl p-1.5 max-w-full"
      >
        {links.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center min-h-[34px] text-center leading-snug px-3 py-1.5 rounded-lg text-[13px] font-medium transition ${
                active
                  ? 'bg-accent text-accent-ink font-semibold'
                  : 'text-sidebar-text/90 hover:text-sidebar-text hover:bg-sidebar-hover'
              }`}
            >
              {t(item.label)}
            </Link>
          );
        })}

        <Link
          to={ROUTES.REGISTER}
          className={`w-full sm:w-auto min-h-[34px] px-3.5 py-1.5 rounded-lg text-[13px] font-semibold flex items-center justify-center text-center leading-snug gap-1.5 transition ${
            pathname === ROUTES.REGISTER
              ? 'bg-accent text-accent-ink'
              : 'bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-accent hover:text-accent-ink hover:border-transparent'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{t('Register Organization')}</span>
        </Link>

        <div className="w-full sm:w-auto sm:pl-1 flex items-center justify-between sm:justify-end">
          <PreferenceControls variant="glass" publicOnly />
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
