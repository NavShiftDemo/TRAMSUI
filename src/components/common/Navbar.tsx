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
        className="flex items-center gap-2.5 self-start bg-[#1C1C1B]/90 backdrop-blur-md border border-[#30342C] rounded-2xl px-3.5 py-2 text-white hover:bg-[#252922] transition max-w-full"
      >
        <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center shadow-sm ring-1 ring-[#30342C] overflow-hidden shrink-0">
          <img
            src={LOGO_SRC}
            alt={`${APP_NAME} ${t('logo')}`}
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <div className="leading-tight min-w-0">
          <span className="font-bold tracking-wider text-sm block text-white">{APP_NAME}</span>
          <span className="text-[10px] text-[#A5AAA0] tracking-wide uppercase block truncate">
            {t('Enterprise Fleet OS')}
          </span>
        </div>
      </Link>

      <nav
        aria-label={t('Authentication navigation')}
        className="w-full sm:w-fit sm:self-start xl:self-auto flex flex-wrap items-center justify-between md:justify-end gap-1.5 bg-[#1C1C1B]/90 backdrop-blur-md border border-[#30342C] rounded-2xl p-1.5 max-w-full"
      >
        {links.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center min-h-[38px] sm:min-h-[36px] text-center leading-snug px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                active
                  ? 'bg-[#C4F000] text-[#111310] font-semibold shadow-sm'
                  : 'text-[#E5E8E2] hover:text-white hover:bg-[#252922]'
              }`}
            >
              {t(item.label)}
            </Link>
          );
        })}

        <Link
          to={ROUTES.REGISTER}
          className={`w-full sm:w-auto min-h-[38px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center text-center leading-snug gap-1.5 transition ${
            pathname === ROUTES.REGISTER
              ? 'bg-[#C4F000] text-[#111310] shadow-sm'
              : 'bg-[#252922] text-[#E5E8E2] border border-[#30342C] hover:bg-[#C4F000] hover:text-[#111310] hover:border-transparent'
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
