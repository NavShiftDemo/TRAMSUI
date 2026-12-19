/**
 * TRAMS Enterprise Tractor Rental & Accounts Login Experience.
 * Theme-aware full-bleed split layout sharing AuthSplitLayout and elevated card framing
 * with live 7-theme multi-selection preview before sign-in.
 */
'use client';

import {
  useState,
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { AuthSplitLayout } from '@/features/auth/components/AuthShowcase';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { isDarkTheme, usePreferencesStore } from '@/store';
import { translateReactNode } from '@/utils/translateNode';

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
  /** Small print under the card. */
  footer?: ReactNode;
};

export function SmokeLogin({
  brand = 'TRAMS',
  brandSubtitle = 'Tractor Rental and Accounts Management System',
  headline = '',
  headlineAccent = '',
  heroDescription = '',
  title = 'Welcome back',
  subtitle = '',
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
  const dark = isDarkTheme(globalTheme);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<null | 'form' | SmokeLoginProvider>(null);
  const reduce = useReducedMotion();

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
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: reduce ? 0.15 : 0.4,
      delay: reduce ? 0 : 0.03 + i * 0.04,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  });

  const loaderOverlay = busy ? (
    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-surface/90 p-6 backdrop-blur-[2px]">
      <CarLoader
        dark={dark}
        accentColor="rgb(var(--trams-accent))"
        speed={1.2}
        label={busy === 'form' ? 'Signing in to TRAMS...' : 'Authenticating account...'}
      />
    </div>
  ) : undefined;

  return (
    <AuthSplitLayout
      brand={brand}
      brandSubtitle={brandSubtitle}
      headline={headline}
      headlineAccent={headlineAccent}
      heroDescription={heroDescription}
      cardWidth="compact"
      language={language}
      onLanguageChange={setLanguage}
      t={t}
      cardOverlay={loaderOverlay}
      belowCard={footer ? translateReactNode(footer, t) : undefined}
      className={className}
    >
      {/* Unified Card Header */}
      <motion.div
        {...rise(0)}
        className="flex items-start sm:items-center gap-3 pb-4 mb-5 border-b border-line"
      >
        <div className="w-9 h-9 rounded-lg bg-accent text-accent-ink flex items-center justify-center shrink-0">
          <LogIn className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight text-heading leading-snug break-words">
            {t(title)}
          </h1>
          {subtitle && (
            <p className="text-xs text-secondary leading-snug break-words mt-0.5">
              {t(subtitle)}
            </p>
          )}
        </div>
      </motion.div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger-text"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span className="break-words">{t(error)}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <motion.div {...rise(1)}>
          <Label htmlFor="email">{t('Email')}</Label>
          <div className="relative mt-1.5">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="operator@company.com"
              className={cn(fieldCls, 'pl-9 pr-3')}
            />
          </div>
        </motion.div>

        <motion.div {...rise(2)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="password">{t('Password')}</Label>
            <Link
              to={forgotPasswordHref}
              className="inline-flex min-h-[32px] -my-1 items-center py-0.5 text-[12px] font-medium text-accent-text underline-offset-4 transition-colors hover:underline"
            >
              {t('Forgot password?')}
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              id="password"
              name="password"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className={cn(fieldCls, 'pl-9 pr-10')}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? t('Hide password') : t('Show password')}
              className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </motion.div>

        <motion.div {...rise(3)} className="pt-1">
          <button
            type="submit"
            disabled={!!busy}
            className="group relative flex h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {busy === 'form' ? (
              <span>{t('Signing in...')}</span>
            ) : (
              <>
                <span>{t('Sign In')}</span>
                <ArrowRight className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </motion.div>
      </form>

      {onProviderSignIn && (
        <>
          <motion.div
            {...rise(4)}
            className="my-5 flex items-center gap-3 text-[12px] text-secondary"
          >
            <span className="h-px flex-1 bg-line" />
            {t('Or')}
            <span className="h-px flex-1 bg-line" />
          </motion.div>

          <motion.div {...rise(5)} className="grid grid-cols-2 gap-3">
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

      <motion.div
        {...rise(6)}
        className="mt-5 pt-4 border-t border-line text-center text-xs text-secondary"
      >
        {t('New organization?')}{' '}
        <Link
          to={signUpHref}
          className="inline-flex items-center font-semibold text-accent-text underline-offset-4 hover:underline"
        >
          {t('Register organization')}
        </Link>
      </motion.div>
    </AuthSplitLayout>
  );
}

const fieldCls =
  'h-[42px] w-full rounded-lg border border-input-border bg-input-bg text-sm text-ink outline-none transition-colors placeholder:text-muted hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20';

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink">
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
      className="flex h-[42px] items-center justify-center gap-2 rounded-lg border border-line bg-input-bg text-sm font-medium text-ink transition hover:bg-elevated disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {busy ? <span>{busyLabel}</span> : children}
    </button>
  );
}

/* ---------------------------------------------------------------------------
 * Brand glyphs (preserved for optional provider prop compatibility)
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
