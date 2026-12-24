import React, { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import {
  TRAMS_AUTH_INPUT_CLASS,
  TRAMS_AUTH_LABEL_CLASS,
  TRAMS_AUTH_PRIMARY_BTN_CLASS,
  TRAMS_AUTH_SECONDARY_BTN_CLASS,
  TramsAuthCardHeader,
  TramsBrandAuthShell,
} from './TramsBrandAuthShell';

export interface TramsBrandLoginProps {
  initialIdentifier?: string;
  initialRememberMe?: boolean;
  error?: string;
  onSubmit: (values: {
    identifier: string;
    password: string;
    rememberMe: boolean;
  }) => void | Promise<void>;
  forgotPasswordHref?: string;
  registerHref?: string;
}

export const TramsBrandLogin: React.FC<TramsBrandLoginProps> = ({
  initialIdentifier = '',
  initialRememberMe = false,
  error,
  onSubmit,
  forgotPasswordHref = ROUTES.FORGOT_PASSWORD,
  registerHref = ROUTES.REGISTER,
}) => {
  const { t } = useTranslation();
  const reduce = useReducedMotion();

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(initialRememberMe);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onSubmit({ identifier, password, rememberMe });
    } finally {
      setBusy(false);
    }
  };

  return (
    <TramsBrandAuthShell>
      <TramsAuthCardHeader
        icon={<User className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />}
        title="Welcome Back"
        subtitle="Sign in to your TRAMS account"
      />

      {/* Inline Error Alert */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{t(error)}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {/* Email / Mobile No. */}
        <div className="space-y-1.5">
          <label htmlFor="trams-login-identifier" className={TRAMS_AUTH_LABEL_CLASS}>
            Email / Mobile No.
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              id="trams-login-identifier"
              name="email"
              type="text"
              inputMode="email"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter your email or mobile number"
              className={cn(TRAMS_AUTH_INPUT_CLASS, 'pl-10 pr-3.5')}
            />
          </div>
        </div>

        {/* Password (with Forgot Password? on same label row!) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="trams-login-password" className={TRAMS_AUTH_LABEL_CLASS}>
              Password
            </label>
            <Link
              to={forgotPasswordHref}
              className="text-[12px] font-bold text-accent-text underline-offset-4 transition-colors hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              id="trams-login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={cn(TRAMS_AUTH_INPUT_CLASS, 'pl-10 pr-10')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-heading"
            >
              {showPassword ? (
                <EyeOff className="h-[17px] w-[17px]" />
              ) : (
                <Eye className="h-[17px] w-[17px]" />
              )}
            </button>
          </div>
        </div>

        {/* Remember Me */}
        <div className="-mt-1 flex items-center">
          <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[12px] font-medium text-secondary hover:text-heading">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input-border accent-accent focus:ring-2 focus:ring-accent/30"
            />
            <span>Remember Me</span>
          </label>
        </div>

        {/* Solid Theme-Accent Primary Button with subtle animated hover glow sweep */}
        <motion.button
          type="submit"
          disabled={busy}
          whileHover={reduce || busy ? undefined : { y: -1 }}
          whileTap={reduce || busy ? undefined : { scale: 0.985, y: 0 }}
          style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
          className={TRAMS_AUTH_PRIMARY_BTN_CLASS}
        >
          {!reduce && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[350%]"
            />
          )}
          {busy ? (
            <>
              <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
              <span className="relative z-10">Signing in...</span>
            </>
          ) : (
            <>
              <span className="relative z-10">Sign In</span>
              <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
            </>
          )}
        </motion.button>
      </form>

      {/* Divider with "or" */}
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[12px] italic text-secondary">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {/* Outlined Secondary Button with theme-aware hover & border accent */}
      <motion.div
        whileHover={reduce ? undefined : { y: -1 }}
        whileTap={reduce ? undefined : { scale: 0.985, y: 0 }}
      >
        <Link to={registerHref} className={TRAMS_AUTH_SECONDARY_BTN_CLASS}>
          <Building2 className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <span>Register Organization</span>
        </Link>
      </motion.div>
    </TramsBrandAuthShell>
  );
};

export default TramsBrandLogin;
