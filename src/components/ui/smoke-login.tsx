/**
 * TRAMS Fleet Login Page.
 * Split sign-in experience with a cinematic heavy machinery & fleet showcase on the left
 * and the workspace authentication form on the right.
 * Respects prefers-reduced-motion and supports Light / Dark themes.
 */
'use client';

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Globe, Moon, Palette } from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import {
  LOGO_SRC,
  SAAS_THEMES,
  resolveThemeDefinition,
} from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { APP_LANGUAGES } from '@/i18n/translations';
import { cn } from '@/lib/utils';
import { isDarkTheme, usePreferencesStore } from '@/store';
import { AppLanguage } from '@/types';
import { translateReactNode } from '@/utils/translateNode';
import fleetShowcaseImg from '@/assets/images/fleet-showcase.jpg';

export type SmokeLoginProvider = 'apple' | 'google';
type Theme = 'light' | 'dark';

export type SmokeLoginProps = {
  brand?: string;
  brandSubtitle?: string;
  headline?: string;
  headlineAccent?: string;
  heroDescription?: string;
  title?: string;
  subtitle?: string;
  error?: string;
  /** Called with the form values. Return a promise to keep the button in its loading state. */
  onSubmit?: (values: { email: string; password: string }) => void | Promise<void>;
  onProviderSignIn?: (provider: SmokeLoginProvider) => void | Promise<void>;
  forgotPasswordHref?: string;
  signUpHref?: string;
  defaultTheme?: Theme;
  className?: string;
  /** Small print under the form. */
  footer?: ReactNode;
};

export function SmokeLogin({
  brand = 'TRAMS',
  brandSubtitle = 'Transport & Machinery Asset Management System',
  headline = 'Operate every asset. Scale with ',
  headlineAccent = 'precision.',
  heroDescription = 'Manage your fleet, machinery, drivers, maintenance and financial operations from one unified platform.',
  title = 'Welcome back',
  subtitle = 'Sign in with your organization credentials to manage assets and dispatch.',
  error,
  onSubmit,
  onProviderSignIn,
  forgotPasswordHref = '/forgot-password',
  signUpHref = '/register',
  className,
  footer,
}: SmokeLoginProps) {
  const { t, language, setLanguage } = useTranslation();
  const globalTheme = usePreferencesStore((s) => s.theme);
  const setGlobalTheme = usePreferencesStore((s) => s.setTheme);
  const activeThemeDef = resolveThemeDefinition(globalTheme);
  const dark = isDarkTheme(globalTheme);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<null | 'form' | SmokeLoginProvider>(null);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const themePopoverRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!themeMenuOpen) return;
    const syncPos = () => {
      const btn = themeBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const width = Math.min(312, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
      setMenuPos({ top: rect.bottom + 8, left, width });
    };
    syncPos();
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        themeBtnRef.current &&
        !themeBtnRef.current.contains(target) &&
        themePopoverRef.current &&
        !themePopoverRef.current.contains(target)
      ) {
        setThemeMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    window.addEventListener('resize', syncPos);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', syncPos);
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [themeMenuOpen]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || !onSubmit) return;
    const data = new FormData(e.currentTarget);
    setBusy('form');
    try {
      await onSubmit({
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
      });
    } finally {
      setBusy(null);
    }
  };

  const provider = async (p: SmokeLoginProvider) => {
    if (busy || !onProviderSignIn) return;
    setBusy(p);
    try {
      await onProviderSignIn(p);
    } finally {
      setBusy(null);
    }
  };

  const rise = (i: number) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(8px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.75, delay: 0.08 + i * 0.05, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <div
      className={cn(
        'relative grid min-h-dvh w-full grid-cols-[minmax(0,1fr)] gap-3 overflow-x-clip bg-canvas p-3 font-sans text-ink transition-colors duration-300 lg:grid-cols-[1.08fr_1fr]',
        className
      )}
    >
      {/* ---- left: heavy machinery & fleet showcase ---- */}
      <section className="relative z-[1] min-h-[300px] min-[400px]:min-h-[330px] sm:min-h-[380px] lg:min-h-0">
        <div
          className="relative h-full overflow-hidden rounded-xl bg-sidebar border border-sidebar-border shadow-card"
        >
          {/* Photorealistic Heavy Machinery & Fleet Showcase */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 flex items-center justify-center p-2 sm:p-4 lg:p-6"
          >
            <img
              src={fleetShowcaseImg}
              alt={t('TRAMS fleet showcase featuring an agricultural tractor, heavy-duty transport truck, hydraulic excavator, and trailer')}
              className="w-full h-full object-contain object-center select-none opacity-85"
            />
          </motion.div>

          {/* Subtle Top & Bottom Scrims for Headline Contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-sidebar/75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-sidebar/85"
          />

          <motion.div {...rise(0)} className="absolute left-4 right-4 top-4 sm:left-7 sm:right-7 sm:top-7 flex items-center gap-2.5 sm:gap-3 z-10 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white p-0.5 flex items-center justify-center ring-1 ring-sidebar-border overflow-hidden shrink-0">
              <img
                src={LOGO_SRC}
                alt={`${brand} ${t('logo')}`}
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="leading-tight min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-[15px] font-bold tracking-tight block text-sidebar-text">
                  {brand}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-sidebar-active-icon shrink-0" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-sidebar-muted block max-w-[270px] leading-snug">
                {t(brandSubtitle)}
              </span>
            </div>
          </motion.div>

          <motion.div
            {...rise(1)}
            className="absolute inset-x-4 bottom-4 sm:inset-x-7 sm:bottom-7 max-w-[27rem] z-10"
          >
            <p className="text-xl min-[400px]:text-2xl sm:text-[28px] font-bold leading-tight tracking-tight text-sidebar-text">
              {t(headline)}{' '}
              <span className="text-sidebar-active-icon">{t(headlineAccent)}</span>
            </p>
            <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-sidebar-muted">
              {t(heroDescription)}
            </p>
          </motion.div>
        </div>
      </section>

      {/* ---- right: theme-aware workspace login surface ---- */}
      <section className="relative z-[1] flex items-center justify-center rounded-xl bg-surface border border-line px-4 pt-14 pb-8 sm:px-10 sm:py-14 shadow-card">
        <div className="absolute right-3 top-3 sm:right-6 sm:top-6 flex items-center gap-2 max-w-[calc(100%-1.5rem)]">
          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-secondary absolute left-2.5 pointer-events-none" />
            <select
              aria-label={t('Language')}
              title={t('Language')}
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="pl-7 pr-6 h-9 rounded-lg border border-input-border bg-input-bg text-[13px] font-medium text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            >
              {APP_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            ref={themeBtnRef}
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            aria-haspopup="dialog"
            aria-expanded={themeMenuOpen}
            aria-label={t('Theme')}
            className="flex h-9 items-center gap-2 rounded-lg border border-input-border bg-input-bg px-2.5 text-[13px] font-medium text-ink transition hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent shrink-0"
          >
            <Palette className="size-3.5 text-secondary shrink-0" />
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: activeThemeDef.swatch }}
            />
            <span className="hidden sm:inline truncate max-w-[115px]">
              {t(activeThemeDef.label)}
            </span>
          </button>
        </div>

        {themeMenuOpen &&
          menuPos &&
          createPortal(
            <div
              ref={themePopoverRef}
              role="dialog"
              aria-label={t('Theme')}
              style={{
                position: 'fixed',
                top: menuPos.top,
                left: menuPos.left,
                width: menuPos.width,
              }}
              className="bg-surface border border-line rounded-xl shadow-lg p-3 z-[70] space-y-2 text-ink max-h-[80vh] overflow-y-auto"
            >
              <p className="text-xs font-semibold text-heading">{t('Theme')}</p>
              <div className="grid grid-cols-1 gap-1.5">
                {SAAS_THEMES.map((item) => {
                  const selected = activeThemeDef.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setGlobalTheme(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition ${
                        selected
                          ? 'bg-accent-soft border-accent text-accent-text font-semibold'
                          : 'bg-surface border-line text-ink hover:bg-elevated'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-6 h-4 rounded border flex overflow-hidden shrink-0"
                          style={{ borderColor: item.borderSwatch }}
                        >
                          <span
                            className="w-2.5 h-full rounded-r-[3px]"
                            style={{ backgroundColor: item.sidebarSwatch }}
                          />
                          <span className="flex-1 h-full" style={{ backgroundColor: item.workspaceSwatch }} />
                        </span>
                        <span className="text-xs truncate">{t(item.label)}</span>
                        {item.mode === 'dark' && <Moon className="w-3 h-3 shrink-0 opacity-70" />}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 text-accent-text shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body
          )}

        {busy && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl p-6 bg-surface/90">
            <CarLoader
              dark={dark}
              accentColor="rgb(var(--trams-accent))"
              speed={1.2}
              label={busy === 'form' ? 'Signing in to TRAMS...' : 'Authenticating account...'}
            />
          </div>
        )}

        <div className="w-full max-w-[380px]">
          <motion.div {...rise(2)} className="mb-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white p-0.5 flex items-center justify-center ring-1 ring-line overflow-hidden shrink-0">
              <img
                src={LOGO_SRC}
                alt={`${brand} ${t('logo')}`}
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="text-sm font-bold tracking-tight text-heading block">
                {brand}
              </span>
              <span className="text-[11px] font-medium text-secondary block truncate">
                {t(brandSubtitle)}
              </span>
            </div>
          </motion.div>

          <motion.div
            {...rise(2)}
            className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-accent-text"
          >
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>{t('Workspace Sign In')}</span>
          </motion.div>

          <motion.h1
            {...rise(2)}
            className="text-[26px] sm:text-[28px] font-bold leading-[1.25] tracking-tight text-heading break-words"
          >
            {t(title)}
          </motion.h1>
          <motion.p {...rise(3)} className="mt-2.5 text-sm leading-relaxed text-secondary">
            {t(subtitle)}
          </motion.p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger-text"
            >
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span className="break-words">{t(error)}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <motion.div {...rise(4)}>
              <Label htmlFor="email">{t('Email')}</Label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="operator@company.com"
                className={fieldCls}
              />
            </motion.div>

            <motion.div {...rise(5)}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="password">{t('Password')}</Label>
                <Link
                  to={forgotPasswordHref}
                  className="inline-flex items-center min-h-[36px] py-1 -my-1.5 text-[12px] font-medium text-secondary transition-colors hover:text-ink"
                >
                  {t('Forgot password?')}
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={cn(fieldCls, 'pr-12')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? t('Hide password') : t('Show password')}
                  className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-[10px] text-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {showPw ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                </button>
              </div>
            </motion.div>

            <motion.div {...rise(6)} className="pt-2">
              <button
                type="submit"
                disabled={!!busy}
                className="group relative flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {busy === 'form' ? (
                  <span>{t('Signing in...')}</span>
                ) : (
                  <>
                    <span>{t('Sign In')}</span>
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 shrink-0" />
                  </>
                )}
              </button>
            </motion.div>
          </form>

          {onProviderSignIn && (
            <>
              <motion.div
                {...rise(7)}
                className="my-7 flex items-center gap-3 text-[12px] text-secondary"
              >
                <span className="h-px flex-1 bg-line" />
                {t('Or')}
                <span className="h-px flex-1 bg-line" />
              </motion.div>

              <motion.div {...rise(8)} className="grid grid-cols-2 gap-3">
                <ProviderButton
                  onClick={() => provider('apple')}
                  busy={busy === 'apple'}
                  busyLabel={t('Connecting...')}
                  disabled={!!busy}
                >
                  <AppleIcon className="size-[17px]" /> Apple
                </ProviderButton>
                <ProviderButton
                  onClick={() => provider('google')}
                  busy={busy === 'google'}
                  busyLabel={t('Connecting...')}
                  disabled={!!busy}
                >
                  <GoogleIcon className="size-[17px]" /> Google
                </ProviderButton>
              </motion.div>
            </>
          )}

          <motion.p {...rise(9)} className="mt-7 text-center text-[13px] text-secondary">
            {t('New organization?')}{' '}
            <Link
              to={signUpHref}
              className="inline-flex items-center min-h-[36px] py-1 -my-1.5 font-semibold text-accent-text underline-offset-4 hover:underline"
            >
              {t('Register organization')}
            </Link>
          </motion.p>

          {footer && (
            <motion.div {...rise(10)} className="mt-8 text-center text-[12px] text-secondary">
              {translateReactNode(footer, t)}
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}

const fieldCls =
  'mt-1.5 h-11 w-full rounded-lg border border-input-border bg-input-bg px-3.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20';

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
      {children}
    </label>
  );
}

function ProviderButton({
  children,
  busy,
  busyLabel,
  ...props
}: { children: ReactNode; busy: boolean; busyLabel: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="flex h-11 items-center justify-center gap-2 rounded-lg border border-line bg-input-bg text-sm font-medium text-ink transition hover:bg-elevated disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {busy ? <span>{busyLabel}</span> : children}
    </button>
  );
}

/* ---------------------------------------------------------------------------
 * Brand glyphs
 * ------------------------------------------------------------------------- */

type IconProps = { className?: string };

function GoogleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function AppleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={className}>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}
