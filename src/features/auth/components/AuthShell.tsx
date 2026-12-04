import React from 'react';
import { BarChart3, CarFront, ShieldCheck, Wrench } from 'lucide-react';
import { Navbar } from '@/components/common';
import { APP_FULL_NAME, POSTER_SRC, VIDEO_SRC } from '@/constants';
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
  { icon: CarFront, title: '32-Table Architecture', desc: 'Fleet, Implements, Maintenance & Expenses' },
  { icon: BarChart3, title: 'Live Financial Ledger', desc: 'Rate Cards, Job Billing & Driver Payroll' },
  { icon: Wrench, title: 'Proactive Servicing', desc: 'Service Schedules & Cost Traceability' },
  { icon: ShieldCheck, title: 'Audit & OTP Verified', desc: 'Complete Data Audit & Error Telemetry' },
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
    <div className="min-h-screen bg-slate-100 p-0 sm:p-3 lg:p-4 flex items-stretch">
      <div className="relative w-full bg-slate-950 rounded-none sm:rounded-3xl overflow-hidden shadow-2xl border-0 sm:border sm:border-slate-800 flex flex-col">
        {/* Background Media & Atmospheric Lighting */}
        <video
          className="absolute inset-0 w-full h-full object-cover opacity-40"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/70 to-indigo-950/80" />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 right-0 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col flex-1 p-4 sm:p-5 lg:p-6 xl:p-8 gap-4 sm:gap-5 lg:gap-6">
          <Navbar />

          {/* Responsive Split Grid:
              - Mobile & Tablet (< 1024px): Editorial header -> Form Card -> Highlight Cards
              - Laptop & Desktop (>= 1024px): Left Hero + Highlights alongside Right Form Card */}
          <div className="flex-1 my-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 xl:gap-10 items-start lg:items-center">
            {/* Editorial Headline & Highlights */}
            <div
              className={`text-white space-y-3.5 sm:space-y-4 ${
                isWideCard ? 'lg:col-span-5' : 'lg:col-span-7'
              }`}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-medium text-indigo-200 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>{t(badgeText)}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-[2.75rem] font-semibold leading-[1.12] tracking-tight">
                {t(headlineTop)}
                <br />
                {t(headlineBottom)}
                <span className="font-serif-accent text-indigo-300">{t(headlineAccent)}</span>.
              </h1>

              <p className="text-xs sm:text-sm xl:text-base text-slate-300 leading-relaxed max-w-xl">
                {t(subtext)}
              </p>

              <div className="hidden lg:grid grid-cols-2 gap-2.5 xl:gap-3 pt-1">
                {highlights.map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="flex items-start gap-2.5 xl:gap-3 bg-white/[0.06] backdrop-blur-md border border-white/10 rounded-2xl p-3 xl:p-3.5"
                  >
                    <div className="p-1.5 xl:p-2 rounded-xl bg-indigo-500/20 text-indigo-300 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{t(title)}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{t(desc)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Auth Form Card */}
            <div
              className={`w-full ${cardMaxWidth} mx-auto ${
                isWideCard ? 'lg:col-span-7 lg:max-w-2xl lg:ml-auto lg:mr-0' : 'lg:col-span-5 lg:ml-auto lg:mr-0'
              }`}
            >
              <div
                className={`bg-white rounded-2xl sm:rounded-3xl shadow-2xl ring-1 ring-black/10 ${
                  isWideCard ? 'p-4 sm:p-6' : 'p-5 sm:p-6 lg:p-7'
                }`}
              >
                {children}
              </div>
            </div>

            {/* Mobile & Tablet Highlights (ordered after Form Card so phones see login/register inputs right away) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:hidden">
              {highlights.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-start gap-2.5 bg-white/[0.06] backdrop-blur-md border border-white/10 rounded-2xl p-3"
                >
                  <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-slate-400 border-t border-white/10 pt-3">
            <span>{t(APP_FULL_NAME)}</span>
            <span>{t('Secured with JWT Bearer Auth, Audit Trail & Encrypted Credentials')}</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
