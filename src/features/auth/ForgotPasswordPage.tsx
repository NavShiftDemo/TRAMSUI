import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { authService } from '@/services/auth.service';
import { useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';
import {
  TRAMS_AUTH_INPUT_CLASS,
  TRAMS_AUTH_LABEL_CLASS,
  TRAMS_AUTH_PRIMARY_BTN_CLASS,
  TRAMS_AUTH_SECONDARY_BTN_CLASS,
  TramsAuthCardHeader,
  TramsBrandAuthShell,
} from './components/TramsBrandAuthShell';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const toastSuccess = useToastStore((s) => s.success);

  const [step, setStep] = useState<'email' | 'otp' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ email: email.trim() });
      setInfo(res.message);
      setStep('otp');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to send the reset verification code right now.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.verifyOtp({ email: email.trim(), otpCode: otpCode.trim(), purpose: 1 });
      if (!res.data?.resetToken) {
        return setError('Could not retrieve reset token.');
      }
      setResetToken(res.data.resetToken);
      setStep('reset');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to verify OTP right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      return setError('New password must be at least 8 characters long.');
    }
    if (newPassword !== confirmPassword) {
      return setError('Passwords do not match.');
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        resetToken,
        newPassword,
        confirmPassword,
      });
      toastSuccess(res.message || 'Password reset successfully!');
      navigate(ROUTES.LOGIN);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to reset your password right now.'));
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = step === 'email' ? '1 / 3' : step === 'otp' ? '2 / 3' : '3 / 3';

  return (
    <TramsBrandAuthShell>
      <TramsAuthCardHeader
        icon={
          step === 'reset' ? (
            <ShieldCheck className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />
          ) : (
            <KeyRound className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />
          )
        }
        title={t('Reset Password')}
        subtitle={
          step === 'email'
            ? t('Enter your registered email')
            : step === 'otp'
              ? t('Enter 6-digit OTP code')
              : t('Enter a new password')
        }
        badge={stepIndex}
      />

      {info && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-accent-border bg-accent-soft px-3 py-2.5 text-[12.5px] font-medium text-accent-text"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{t(info)}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{t(error)}</span>
        </div>
      )}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[12px] bg-surface/90 p-4 backdrop-blur-[1px]">
            <CarLoader
              dark={false}
              accentColor="rgb(var(--trams-accent))"
              speed={1.2}
              label={
                step === 'email'
                  ? t('Sending verification OTP...')
                  : step === 'otp'
                    ? t('Verifying OTP code...')
                    : t('Updating password...')
              }
            />
          </div>
        )}

        {step === 'email' && (
          <form noValidate onSubmit={(e) => void handleSendOtp(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="trams-forgot-email" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('Account Email')}
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
                  aria-hidden="true"
                />
                <input
                  id="trams-forgot-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className={cn(TRAMS_AUTH_INPUT_CLASS, 'pl-10 pr-3.5')}
                />
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={reduce || loading ? undefined : { y: -1 }}
              whileTap={reduce || loading ? undefined : { scale: 0.985, y: 0 }}
              style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
              className={TRAMS_AUTH_PRIMARY_BTN_CLASS}
            >
              {!reduce && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[350%]"
                />
              )}
              {loading ? (
                <>
                  <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
                  <span className="relative z-10">{t('Sending...')}</span>
                </>
              ) : (
                <>
                  <span className="relative z-10">{t('Send Reset OTP')}</span>
                  <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
                </>
              )}
            </motion.button>
          </form>
        )}

        {step === 'otp' && (
          <form noValidate onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="trams-forgot-otp" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('6-Digit OTP Code')}
              </label>
              <input
                id="trams-forgot-otp"
                inputMode="numeric"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className={cn(
                  TRAMS_AUTH_INPUT_CLASS,
                  'h-12 text-center text-xl font-bold tracking-[0.35em] tabular-nums sm:tracking-[0.5em]'
                )}
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={reduce || loading ? undefined : { y: -1 }}
              whileTap={reduce || loading ? undefined : { scale: 0.985, y: 0 }}
              style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
              className={TRAMS_AUTH_PRIMARY_BTN_CLASS}
            >
              {loading ? (
                <>
                  <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
                  <span className="relative z-10">{t('Verifying...')}</span>
                </>
              ) : (
                <>
                  <span className="relative z-10">{t('Verify OTP')}</span>
                  <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
                </>
              )}
            </motion.button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setOtpCode('');
                  setError('');
                  setInfo('');
                }}
                className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-accent-text hover:underline"
              >
                {t('← Change email')}
              </button>
            </div>
          </form>
        )}

        {step === 'reset' && (
          <form noValidate onSubmit={(e) => void handleReset(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="trams-reset-password" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('New Password')}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
                  aria-hidden="true"
                />
                <input
                  id="trams-reset-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className={cn(TRAMS_AUTH_INPUT_CLASS, 'pl-10 pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-heading"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-[17px] w-[17px]" />
                  ) : (
                    <Eye className="h-[17px] w-[17px]" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="trams-reset-confirm" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('Confirm Password')}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
                  aria-hidden="true"
                />
                <input
                  id="trams-reset-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className={cn(TRAMS_AUTH_INPUT_CLASS, 'pl-10 pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-heading"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-[17px] w-[17px]" />
                  ) : (
                    <Eye className="h-[17px] w-[17px]" />
                  )}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={reduce || loading ? undefined : { y: -1 }}
              whileTap={reduce || loading ? undefined : { scale: 0.985, y: 0 }}
              style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
              className={TRAMS_AUTH_PRIMARY_BTN_CLASS}
            >
              {loading ? (
                <>
                  <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
                  <span className="relative z-10">{t('Updating...')}</span>
                </>
              ) : (
                <>
                  <span className="relative z-10">{t('Update Password')}</span>
                  <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
                </>
              )}
            </motion.button>
          </form>
        )}
      </div>

      {/* Divider with "or" */}
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[12px] italic text-secondary">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {/* Back to Login Button */}
      <motion.div
        whileHover={reduce ? undefined : { y: -1 }}
        whileTap={reduce ? undefined : { scale: 0.985, y: 0 }}
      >
        <Link to={ROUTES.LOGIN} className={TRAMS_AUTH_SECONDARY_BTN_CLASS}>
          <ArrowLeft className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <span>{t('Back to Login')}</span>
        </Link>
      </motion.div>
    </TramsBrandAuthShell>
  );
};
