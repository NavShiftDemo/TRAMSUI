import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { AuthShell } from './components/AuthShell';
import { Button, Input } from '@/components/ui';
import { Alert } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);

  const [step, setStep] = useState<'email' | 'otp' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    <AuthShell
      badgeText="Account Recovery"
      headlineTop="Secure recovery."
      headlineBottom="Back on route "
      headlineAccent="fast"
      subtext="Verify your identity via a time-limited 6-digit OTP and set a new password with signed token verification."
    >
      <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            {step === 'reset' ? <ShieldCheck className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('Reset Password')}</h2>
            <p className="text-xs text-slate-500">
              {step === 'email'
                ? t('Request email verification OTP')
                : step === 'otp'
                  ? t('Validate 6-digit OTP code')
                  : t('Choose a new strong password')}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
          {stepIndex}
        </span>
      </div>

      {info && <div className="mb-4"><Alert type="info" message={info} /></div>}
      {error && <div className="mb-4"><Alert type="error" message={error} /></div>}

      {step === 'email' && (
        <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-4">
          <Input
            label="Account Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
          />
          <Button type="submit" isLoading={loading} size="lg" className="w-full">
            Send Reset OTP
          </Button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
          <Input
            label="6-Digit OTP Code"
            maxLength={6}
            required
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="text-center tracking-[0.5em] text-xl font-bold tabular-nums"
          />
          <Button type="submit" isLoading={loading} size="lg" className="w-full">
            Verify OTP
          </Button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={(e) => void handleReset(e)} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 characters"
          />
          <Input
            label="Confirm Password"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm password"
          />
          <Button type="submit" isLoading={loading} size="lg" className="w-full">
            Update Password
          </Button>
        </form>
      )}

      <div className="mt-5 pt-4 border-t border-slate-100 text-center">
        <Link to={ROUTES.LOGIN} className="text-xs font-medium text-slate-600 hover:text-slate-950">
          {t('← Back to Sign In')}
        </Link>
      </div>
    </AuthShell>
  );
};
