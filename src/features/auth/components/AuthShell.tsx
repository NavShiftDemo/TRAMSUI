import React from 'react';
import { BarChart3, CarFront, ShieldCheck, Wrench } from 'lucide-react';
import { Navbar } from '@/components/common';
import { APP_FULL_NAME, APP_NAME, LOGO_SRC } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';

interface AuthShellProps {
  children: React.ReactNode;
  badgeText?: string;
  headlineTop?: string;
  headlineBottom?: string;
  headlineAccent?: string;
  subtext?: string;
  cardMaxWidth?: 'max-w-md' | 'max-w-2xl';
}

const highlights = [
  {
    icon: CarFront,
    title: 'Fleet & Asset Management',
    desc: 'Vehicles, Implements & Operator Assignments',
  },
  {
    icon: BarChart3,
    title: 'Live Financial Ledger',
    desc: 'Rate Cards, Job Billing & Driver Payroll',
  },
  {
    icon: Wrench,
    title: 'Proactive Maintenance',
    desc: 'Service Schedules & Cost Traceability',
  },
  {
    icon: ShieldCheck,
    title: 'Audit & Access Control',
    desc: 'Role-Based Security & Activity Telemetry',
  },
];

export const AuthShell: React.FC<AuthShellProps> = ({
  children,
  badgeText = 'Transport & Machinery Asset Platform',
  headlineTop = 'Operate every asset.',
  headlineBottom = 'Scale with ',
  headlineAccent = 'precision',
  subtext = 'Unified multi-tenant control for vehicles, implements, driver operations, maintenance tracking, and reconciled job billing.',
  cardMaxWidth = 'max-w-md',
}) => {
  const { t } = useTranslation();
  const isWideCard = cardMaxWidth === 'max-w-2xl';

  return (
    <div className="min-h-screen bg-[#0E1B30] p-0 sm:p-3 lg:p-4 flex items-stretch">
      <div className="relative w-full bg-[#112139] rounded-none sm:rounded-xl overflow-x-clip shadow-lg border-0 sm:border sm:border-[#223858] flex flex-col">
        <div className="relative z-10 flex flex-col flex-1 p-3.5 sm:p-5 lg:p-6 xl:p-8 gap-4 sm:gap-6 lg:gap-8">
          <Navbar />

          {/* Responsive Split Grid */}
          <div className="flex-1 my-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 xl:gap-12 items-start lg:items-center">
            {/* Left Section: Dark Navy Brand Showcase */}
            <div
              className={`text-[#E8EEF6] space-y-3 sm:space-y-5 min-w-0 ${
                isWideCard ? 'lg:col-span-5' : 'lg:col-span-7'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#162947] border border-[#223858] text-xs font-medium text-[#E8EEF6]">
                  <span className="w-2 h-2 rounded-full bg-[#C4F000] shrink-0" />
                  <span>{t(badgeText)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1B304B] border border-[#284266] text-xs font-semibold text-white">
                  <img
                    src={LOGO_SRC}
                    alt={`${APP_NAME} ${t('logo')}`}
                    className="w-4 h-4 rounded-full bg-white object-contain shrink-0"
                  />
                  <span>{APP_NAME}</span>
                </span>
              </div>

              <h1 className="text-2xl min-[400px]:text-3xl sm:text-4xl lg:text-[2.5rem] font-bold text-white leading-tight tracking-tight">
                {t(headlineTop)}
                <br />
                {t(headlineBottom)}
                <span className="text-[#C4F000]">{t(headlineAccent)}</span>.
              </h1>

              <p className="text-sm xl:text-base text-[#9CABBF] leading-relaxed max-w-xl">
                {t(subtext)}
              </p>

              <div className="hidden lg:grid grid-cols-2 gap-3 pt-2">
                {highlights.map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="flex items-start gap-3 bg-[#162947] border border-[#223858] rounded-xl p-3.5"
                  >
                    <div className="p-2 rounded-lg bg-[#203B59] text-[#C4F000] border border-[#2D4D73] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{t(title)}</p>
                      <p className="text-xs text-[#9CABBF] mt-0.5 leading-snug">{t(desc)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Section: Corporate Form Card (theme-aware #FFFFFF light / #132036 dark) */}
            <div
              className={`w-full ${cardMaxWidth} mx-auto ${
                isWideCard
                  ? 'lg:col-span-7 lg:max-w-2xl lg:ml-auto lg:mr-0'
                  : 'lg:col-span-5 lg:ml-auto lg:mr-0'
              }`}
            >
              <div
                className={`bg-surface text-ink rounded-xl shadow-lg border border-line ${
                  isWideCard ? 'p-4 sm:p-6' : 'p-4 sm:p-7'
                }`}
              >
                {children}
              </div>
            </div>

            {/* Mobile & Tablet Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:hidden">
              {highlights.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-start gap-2.5 bg-[#162947] border border-[#223858] rounded-xl p-3.5"
                >
                  <div className="p-2 rounded-lg bg-[#203B59] text-[#C4F000] border border-[#2D4D73] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{t(title)}</p>
                    <p className="text-xs text-[#9CABBF] mt-0.5 leading-snug">{t(desc)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[#9CABBF] border-t border-[#223858] pt-3">
            <span>{t(APP_FULL_NAME)}</span>
            <span>{t('Secured with JWT Bearer Auth, Audit Trail & Encrypted Credentials')}</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
