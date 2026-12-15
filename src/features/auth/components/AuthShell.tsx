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
    <div className="trams-auth-scope dark min-h-screen bg-[#0D0D0B] p-0 sm:p-3 lg:p-4 flex items-stretch">
      <div className="relative w-full bg-[#111310] rounded-none sm:rounded-3xl overflow-x-clip shadow-2xl border-0 sm:border sm:border-[#30342C] flex flex-col">
        {/* Static Midnight Charcoal Background & Subtle Lime Glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 14% 18%, rgba(196, 240, 0, 0.09), transparent 42%), radial-gradient(circle at 86% 82%, rgba(196, 240, 0, 0.05), transparent 40%), linear-gradient(135deg, #0D0D0B 0%, #111310 52%, #191B17 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 flex flex-col flex-1 p-3.5 sm:p-5 lg:p-6 xl:p-8 gap-4 sm:gap-6 lg:gap-8">
          <Navbar />

          {/* Responsive Split Grid:
              - Mobile & Tablet (< 1024px): Editorial header -> Form Card -> Highlight Cards
              - Laptop & Desktop (>= 1024px): Left Hero + Highlights alongside Right Form Card */}
          <div className="flex-1 my-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 xl:gap-12 items-start lg:items-center">
            {/* Left Section: Brand Identity, Headline & Highlights */}
            <div
              className={`text-[#F5F6F6] space-y-3 sm:space-y-5 min-w-0 ${isWideCard ? 'lg:col-span-5' : 'lg:col-span-7'
                }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#191B17] border border-[#30342C] text-[11px] sm:text-xs font-medium text-[#C4F000]">
                  <span className="w-2 h-2 rounded-full bg-[#C4F000] shrink-0" />
                  <span>{t(badgeText)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#20221D] border border-[#30342C] text-[11px] font-semibold tracking-wide text-[#E5E8E2]">
                  <img
                    src={LOGO_SRC}
                    alt={`${APP_NAME} ${t('logo')}`}
                    className="w-4 h-4 rounded-full bg-white object-contain shrink-0"
                  />
                  <span>{APP_NAME}</span>
                </span>
              </div>

              <h1 className="text-2xl min-[400px]:text-3xl sm:text-4xl lg:text-[2.65rem] xl:text-5xl font-semibold text-white leading-tight tracking-tight">
                {t(headlineTop)}
                <br />
                {t(headlineBottom)}
                <span className="text-[#C4F000]">{t(headlineAccent)}</span>.
              </h1>

              <p className="text-sm xl:text-base text-[#A5AAA0] leading-relaxed max-w-xl">
                {t(subtext)}
              </p>

              <div className="hidden lg:grid grid-cols-2 gap-3 pt-2">
                {highlights.map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="flex items-start gap-3 bg-[#191B17]/95 border border-[#30342C] rounded-2xl p-3.5 shadow-card"
                  >
                    <div className="p-2 rounded-xl bg-[#C4F000]/15 text-[#C4F000] border border-[#C4F000]/30 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{t(title)}</p>
                      <p className="text-[11px] text-[#A5AAA0] mt-0.5 leading-snug">{t(desc)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Section: Auth Form Card */}
            <div
              className={`w-full ${cardMaxWidth} mx-auto ${isWideCard ? 'lg:col-span-7 lg:max-w-2xl lg:ml-auto lg:mr-0' : 'lg:col-span-5 lg:ml-auto lg:mr-0'
                }`}
            >
              <div
                className={`bg-[#191B17] text-[#F5F6F6] rounded-2xl sm:rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-[#30342C] ring-1 ring-white/[0.05] ${isWideCard ? 'p-4 sm:p-6' : 'p-4 sm:p-7'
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
                  className="flex items-start gap-2.5 bg-[#191B17] border border-[#30342C] rounded-2xl p-3.5"
                >
                  <div className="p-2 rounded-xl bg-[#C4F000]/15 text-[#C4F000] border border-[#C4F000]/30 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{t(title)}</p>
                    <p className="text-[11px] text-[#A5AAA0] mt-0.5 leading-snug">{t(desc)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-[#A5AAA0] border-t border-[#30342C] pt-3">
            <span>{t(APP_FULL_NAME)}</span>
            <span>{t('Secured with JWT Bearer Auth, Audit Trail & Encrypted Credentials')}</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
