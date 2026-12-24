import React from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ChevronDown,
  Globe,
  Palette,
  ReceiptText,
  Tractor,
  WalletCards,
} from 'lucide-react';
import { ThemeSelectorPanel, useFloatingPopover } from '@/components/common/ThemeSelectorPanel';
import { APP_FULL_NAME, APP_NAME, DEFAULT_THEME, LOGO_SRC, resolveThemeDefinition } from '@/constants';
import { APP_LANGUAGES } from '@/i18n/translations';
import { cn } from '@/lib/utils';
import { isDarkTheme, usePreferencesStore } from '@/store';
import { AppLanguage } from '@/types';
import { FleetSceneBackground, FleetSceneIllustration } from './FleetSceneIllustration';

const SHOWCASE_PILLARS = [
  { icon: Tractor, titleKey: 'Vehicles & Implements' },
  { icon: ReceiptText, titleKey: 'Jobs & Rate Cards' },
  { icon: WalletCards, titleKey: 'Ledger & Payroll' },
] as const;

export const AUTH_VISUAL_GRADIENT =
  'linear-gradient(165deg, rgb(var(--trams-sidebar)) 0%, rgb(var(--trams-sidebar-deep)) 100%)';

export interface AuthTopControlsProps {
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  t: (text: string) => string;
}

/**
 * Shared Language & Light Theme Picker bar used cleanly on all public auth views.
 */
export const AuthTopControls: React.FC<AuthTopControlsProps> = ({
  language,
  onLanguageChange,
  t,
}) => {
  const globalTheme = usePreferencesStore((s) => s.theme);
  const setGlobalTheme = usePreferencesStore((s) => s.setTheme);
  const effectiveTheme = isDarkTheme(globalTheme) ? DEFAULT_THEME : globalTheme;
  const activeThemeDef = resolveThemeDefinition(effectiveTheme);
  const themePopover = useFloatingPopover(416);

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
      <div className="relative flex items-center">
        <Globe className="pointer-events-none absolute left-2 sm:left-2.5 size-3 sm:size-3.5 text-secondary" />
        <select
          aria-label={t('Language')}
          title={t('Language')}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as AppLanguage)}
          className="h-8 sm:h-9 max-w-[84px] sm:max-w-[116px] rounded-lg border border-input-border bg-surface pl-6 pr-1 sm:pl-7 sm:pr-5 text-[11px] sm:text-[13px] font-medium text-ink transition-colors hover:border-line-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        >
          {APP_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeLabel}
            </option>
          ))}
        </select>
      </div>

      <button
        ref={themePopover.triggerRef}
        type="button"
        onClick={() => themePopover.setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={themePopover.open}
        title={`${t('Theme')}: ${t(activeThemeDef.label)}`}
        aria-label={`${t('Theme')}: ${t(activeThemeDef.label)}`}
        className={cn(
          'relative flex h-8 sm:h-9 shrink-0 items-center gap-1.5 sm:gap-2 rounded-lg border px-2 sm:px-2.5 text-[11px] sm:text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          themePopover.open
            ? 'border-accent bg-accent-soft text-accent-text'
            : 'border-input-border bg-surface text-ink hover:border-line-strong hover:bg-elevated'
        )}
      >
        <Palette className="size-3.5 text-accent-text shrink-0" />
        <span className="hidden min-[380px]:flex items-center -space-x-1 shrink-0" aria-hidden="true">
          <span
            className="h-3 w-3 rounded-full border border-white/70 dark:border-black/30"
            style={{ backgroundColor: activeThemeDef.sidebarSwatch }}
          />
          <span
            className="h-3 w-3 rounded-full border border-white/70 dark:border-black/30"
            style={{ backgroundColor: activeThemeDef.swatch }}
          />
        </span>
        <span className="hidden sm:inline truncate max-w-[112px]">
          {t(activeThemeDef.label)}
        </span>
        <ChevronDown
          className={cn(
            'size-3.5 text-secondary transition-transform duration-200 shrink-0',
            themePopover.open && 'rotate-180'
          )}
        />
      </button>

      {themePopover.open &&
        themePopover.pos &&
        createPortal(
          <div
            ref={themePopover.popoverRef}
            role="dialog"
            aria-label={t('Theme')}
            data-theme={effectiveTheme}
            style={{
              position: 'fixed',
              top: themePopover.pos.openUp ? undefined : themePopover.pos.top,
              bottom: themePopover.pos.openUp
                ? window.innerHeight - themePopover.pos.top
                : undefined,
              left: themePopover.pos.left,
              width: themePopover.pos.width,
              maxHeight: themePopover.pos.maxHeight,
            }}
            className="z-[80] overflow-y-auto rounded-xl border border-line-strong bg-elevated p-2.5 text-ink shadow-2xl"
          >
            <ThemeSelectorPanel
              compact
              lightOnly
              theme={effectiveTheme}
              onSelect={setGlobalTheme}
              t={t}
            />
          </div>,
          document.body
        )}
    </div>
  );
};

export interface AuthMobileBannerProps {
  brand?: string;
  brandSubtitle?: string;
  t: (text: string) => string;
}

export const AuthMobileBanner: React.FC<AuthMobileBannerProps> = ({
  brand = APP_NAME,
  brandSubtitle = APP_FULL_NAME,
  t,
}) => {
  const reduce = useReducedMotion();

  return (
    <motion.header
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden border-b border-sidebar-border px-4 py-3.5 sm:px-6 lg:hidden"
      style={{ background: AUTH_VISUAL_GRADIENT }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-25 blur-2xl"
        style={{ backgroundColor: 'rgb(var(--trams-sidebar-accent))' }}
      />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden"
            style={{
              boxShadow:
                '0 0 0 2px rgb(var(--trams-sidebar-accent) / 0.32), 0 8px 18px -6px rgb(var(--trams-sidebar-accent) / 0.45)',
            }}
          >
            <img
              src={LOGO_SRC}
              alt={`${brand} ${t('logo')}`}
              className="h-full w-full rounded-full object-contain"
            />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-bold tracking-tight text-sidebar-text">
                {brand}
              </span>
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: 'rgb(var(--trams-brand-lime))' }}
                aria-hidden="true"
              />
            </div>
            <span className="block text-[11px] font-medium leading-snug text-sidebar-muted">
              {t(brandSubtitle)}
            </span>
          </div>
        </div>

        <FleetSceneIllustration
          compact
          className="hidden min-[420px]:block w-36 sm:w-44 shrink-0"
        />
      </div>
    </motion.header>
  );
};

export interface AuthShowcaseColumnProps {
  brand?: string;
  brandSubtitle?: string;
  headline?: string;
  headlineAccent?: string;
  heroDescription?: string;
  t: (text: string) => string;
}

export const AuthShowcaseColumn: React.FC<AuthShowcaseColumnProps> = ({
  brand = APP_NAME,
  brandSubtitle = APP_FULL_NAME,
  headline = 'Vehicle Operations & Accounts,',
  headlineAccent = 'Unified.',
  heroDescription = '',
  t,
}) => {
  const reduce = useReducedMotion();

  return (
    <section className="relative hidden lg:flex lg:min-h-dvh">
      <div
        className="relative flex w-full flex-col justify-between gap-4 overflow-hidden border-r border-sidebar-border px-8 py-7 xl:px-12 xl:py-9 transition-colors duration-300"
        style={{ background: AUTH_VISUAL_GRADIENT }}
      >
        <FleetSceneBackground />

        {/* Top Brand Identity */}
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="h-11 w-11 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                boxShadow:
                  '0 0 0 2px rgb(var(--trams-sidebar-accent) / 0.34), 0 10px 24px -6px rgb(var(--trams-sidebar-accent) / 0.5)',
              }}
            >
              <img
                src={LOGO_SRC}
                alt={`${brand} ${t('logo')}`}
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-[18px] font-bold tracking-tight text-sidebar-text">
                  {brand}
                </span>
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: 'rgb(var(--trams-brand-lime))',
                    boxShadow: '0 0 8px rgb(var(--trams-brand-lime) / 0.75)',
                  }}
                  aria-hidden="true"
                />
              </div>
              <span className="mt-0.5 block text-xs font-medium leading-snug text-sidebar-muted">
                {t(brandSubtitle)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Center Multi-Vehicle Animated Motion Stage */}
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto my-auto flex w-full max-w-[540px] flex-1 items-center"
        >
          <FleetSceneIllustration t={t} />
        </motion.div>

        {/* Bottom Compact Content */}
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 space-y-3"
        >
          {(headline || headlineAccent || heroDescription) && (
            <div className="max-w-[32rem]">
              {(headline || headlineAccent) && (
                <h2 className="text-lg xl:text-[21px] font-bold leading-snug tracking-tight text-sidebar-text">
                  {headline ? t(headline) : null}{' '}
                  {headlineAccent ? (
                    <span style={{ color: 'rgb(var(--trams-sidebar-active-icon))' }}>
                      {t(headlineAccent)}
                    </span>
                  ) : null}
                </h2>
              )}
              {heroDescription && (
                <p className="mt-1.5 text-xs leading-relaxed text-sidebar-muted">
                  {t(heroDescription)}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-3">
            {SHOWCASE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.titleKey} className="inline-flex items-center gap-1.5 min-w-0">
                  <Icon
                    className="size-3.5 shrink-0"
                    style={{ color: 'rgb(var(--trams-brand-lime))' }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[12px] font-medium tracking-tight text-sidebar-text/90">
                    {t(pillar.titleKey)}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export interface AuthSplitLayoutProps {
  children: React.ReactNode;
  brand?: string;
  brandSubtitle?: string;
  headline?: string;
  headlineAccent?: string;
  heroDescription?: string;
  cardWidth?: 'compact' | 'wide';
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  t: (text: string) => string;
  cardOverlay?: React.ReactNode;
  belowCard?: React.ReactNode;
  className?: string;
}

/**
 * Unified split-screen frame with fixed proportions and elevated card surface
 * shared across Login, Reset Password, and Register Organization.
 */
export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  children,
  brand = APP_NAME,
  brandSubtitle = APP_FULL_NAME,
  headline,
  headlineAccent,
  heroDescription,
  cardWidth = 'compact',
  language,
  onLanguageChange,
  t,
  cardOverlay,
  belowCard,
  className,
}) => {
  return (
    <div
      className={cn(
        'relative grid min-h-dvh w-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] overflow-x-clip bg-canvas font-sans text-ink transition-colors duration-300 lg:grid-cols-[1.08fr_1fr] lg:grid-rows-1',
        className
      )}
    >
      <AuthMobileBanner brand={brand} brandSubtitle={brandSubtitle} t={t} />

      <AuthShowcaseColumn
        brand={brand}
        brandSubtitle={brandSubtitle}
        headline={headline}
        headlineAccent={headlineAccent}
        heroDescription={heroDescription}
        t={t}
      />

      <section className="relative flex flex-col justify-between bg-canvas px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-7 transition-colors duration-300">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-[0.06] blur-3xl"
          style={{ backgroundColor: 'rgb(var(--trams-accent))' }}
        />

        {/* Fixed Top-Right Language & 7-Theme Controls */}
        <div className="relative z-10 flex items-center justify-end gap-2 pb-3 sm:pb-5">
          <AuthTopControls
            language={language}
            onLanguageChange={onLanguageChange}
            t={t}
          />
        </div>

        {/* Centered Elevated Auth Card */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center py-2">
          <div
            className={cn(
              'relative w-full rounded-2xl border border-line bg-surface p-5 sm:p-7 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.12)] transition-colors duration-300',
              cardWidth === 'wide' ? 'max-w-[540px]' : 'max-w-[420px]'
            )}
          >
            {cardOverlay}
            {children}
          </div>

          {belowCard && (
            <div className="mt-4 w-full max-w-[540px] text-center text-[11px] sm:text-xs text-secondary">
              {belowCard}
            </div>
          )}
        </div>

        <div aria-hidden="true" />
      </section>
    </div>
  );
};
