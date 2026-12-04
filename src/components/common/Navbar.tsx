import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Truck, ShieldCheck } from 'lucide-react';
import { APP_NAME, ROUTES } from '@/constants';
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
    <header className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
      <Link
        to={ROUTES.LOGIN}
        className="flex items-center gap-2.5 self-start bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-3.5 py-2 text-white hover:bg-white/15 transition"
      >
        <div className="w-8 h-8 rounded-xl bg-white text-slate-950 flex items-center justify-center shadow-sm shrink-0">
          <Truck className="w-4 h-4" />
        </div>
        <div className="leading-tight">
          <span className="font-bold tracking-wider text-sm block">{APP_NAME}</span>
          <span className="text-[10px] text-slate-300 tracking-wide uppercase block">Enterprise Fleet OS</span>
        </div>
      </Link>

      <nav
        aria-label="Authentication navigation"
        className="w-full sm:w-auto flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-1.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-1.5"
      >
        {links.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 sm:flex-initial text-center px-3 py-2 sm:py-1.5 rounded-xl text-xs font-medium transition whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {t(item.label)}
            </Link>
          );
        })}

        <Link
          to={ROUTES.REGISTER}
          className={`w-full sm:w-auto px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
            pathname === ROUTES.REGISTER
              ? 'bg-emerald-400 text-slate-950 shadow-sm'
              : 'bg-indigo-500 text-white hover:bg-indigo-400'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{t('Register Organization')}</span>
        </Link>

        <div className="pl-1">
          <PreferenceControls variant="glass" publicOnly />
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
