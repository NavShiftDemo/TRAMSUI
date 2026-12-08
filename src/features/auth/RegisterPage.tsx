import React, { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, MailCheck, ShieldCheck } from 'lucide-react';
import { AuthShell } from './components/AuthShell';
import { Button, Input } from '@/components/ui';
import { Alert } from '@/components/feedback';
import { CarLoader } from '@/components/CarLoader';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [form, setForm] = useState({
    businessName: '',
    companyEmail: '',
    companyPhoneNo: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhoneNo: '',
    alternatePhoneNo: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [otpCode, setOtpCode] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      return setError('Password and confirm password do not match.');
    }

    setLoading(true);
    try {
      const res = await authService.registerTenant(form);
      setInfoMsg(res.message);
      const deliveryFailed =
        res.message.toLowerCase().includes('failed') ||
        res.message.toLowerCase().includes('timed out');
      setCooldown(deliveryFailed ? 0 : 60);
      setStep('otp');
      if (!deliveryFailed) {
        toastSuccess('Verification OTP sent to owner email.');
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to register your organization right now. Please try again.');
      setError(msg);
      if (msg.toLowerCase().includes('pending verification')) {
        setInfoMsg('Enter your verification OTP below or click Resend OTP to receive a fresh code.');
        setCooldown(0);
        setStep('otp');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (otpCode.trim().length !== 6) {
      return setError('Please enter the 6-digit OTP code sent to your email.');
    }

    setLoading(true);
    try {
      const res = await authService.verifyTenantEmail({
        email: form.ownerEmail.trim(),
        otpCode: otpCode.trim(),
      });
      toastSuccess(res.message || 'Organization verified and activated!');
      navigate(ROUTES.LOGIN);
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired OTP code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !form.ownerEmail.trim()) return;
    setError('');
    setLoading(true);
    try {
      const res = await authService.resendTenantOtp({ email: form.ownerEmail.trim() });
      setInfoMsg(res.message);
      setCooldown(60);
      toastSuccess('A new verification OTP has been dispatched.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not resend OTP right now.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badgeText="New Organization Onboarding"
      headlineTop="Launch your tenant."
      headlineBottom="Verify in one "
      headlineAccent="step"
      subtext="Register your company workspace and owner credentials. An encrypted 6-digit email OTP activates your tenant immediately."
      cardMaxWidth="max-w-2xl"
    >
      {/* Step Progress */}
      <div className="flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-line">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#C4F000] text-[#111310] flex items-center justify-center shrink-0">
            {step === 'form' ? <Building2 className="w-4 h-4" /> : <MailCheck className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white truncate">
              {step === 'form' ? 'Organization & Owner Setup' : 'Verify Owner Email'}
            </h2>
            <p className="text-xs text-[#A5AAA0] truncate">
              {step === 'form'
                ? t('Step 1 of 2 — Enter organization and primary owner account details')
                : `${t('Step 2 of 2 — Enter the 6-digit OTP sent to')} ${form.ownerEmail}`}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-subtle text-ink border border-line text-[11px] font-semibold shrink-0">
          {step === 'form' ? '1 / 2' : '2 / 2'}
        </span>
      </div>

      {infoMsg && <div className="mb-3"><Alert type="info" message={infoMsg} /></div>}
      {error && <div className="mb-3"><Alert type="error" message={error} /></div>}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-[#0D0D0B]/88 backdrop-blur-[2px] p-4">
            <CarLoader
              dark
              accentColor="#C4F000"
              speed={1.2}
              label={
                step === 'form'
                  ? t('Creating organization workspace...')
                  : t('Activating organization...')
              }
            />
          </div>
        )}

      {step === 'form' ? (
        <form onSubmit={(e) => void handleRegister(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5 gap-y-2.5">
          <Input
            compact
            label="Business Name"
            required
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            placeholder="NavShift Logistics Pvt Ltd"
          />
          <Input
            compact
            label="Company Email"
            type="email"
            required
            value={form.companyEmail}
            onChange={(e) => setForm({ ...form, companyEmail: e.target.value })}
            placeholder="info@company.com"
          />
          <Input
            compact
            label="Company Phone"
            required
            value={form.companyPhoneNo}
            onChange={(e) => setForm({ ...form, companyPhoneNo: e.target.value })}
            placeholder="+91 9876543210"
          />
          <Input
            compact
            label="Owner Full Name"
            required
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            placeholder="Kavin Kumar"
          />
          <Input
            compact
            label="Owner Email (Login ID)"
            type="email"
            required
            value={form.ownerEmail}
            onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
            placeholder="owner@company.com"
          />
          <Input
            compact
            label="Owner Phone"
            required
            value={form.ownerPhoneNo}
            onChange={(e) => setForm({ ...form, ownerPhoneNo: e.target.value })}
            placeholder="+91 9876543210"
          />
          <Input
            compact
            label="Alternate Phone"
            value={form.alternatePhoneNo}
            onChange={(e) => setForm({ ...form, alternatePhoneNo: e.target.value })}
            placeholder="Optional"
          />
          <Input
            compact
            label="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="City / HQ address"
          />
          <Input
            compact
            label="Password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Min 8 characters"
          />
          <Input
            compact
            label="Confirm Password"
            type="password"
            required
            minLength={8}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            placeholder="Repeat password"
          />

          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-line mt-0.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs">
              <Link to={ROUTES.LOGIN} className="font-medium text-[#A5AAA0] hover:text-white">
                Already active? Sign in
              </Link>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMsg('');
                  setCooldown(0);
                  setStep('otp');
                }}
                className="font-semibold text-[#C4F000] hover:underline"
              >
                {t('Verify pending OTP →')}
              </button>
            </div>
            <Button type="submit" isLoading={loading} className="w-full sm:w-auto">
              Create &amp; Send Email OTP
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4 max-w-md mx-auto py-2">
          <Input
            label="Owner Email"
            type="email"
            required
            value={form.ownerEmail}
            onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
            placeholder="owner@company.com"
          />

          <Input
            label="6-Digit Verification OTP"
            maxLength={6}
            required
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="text-center tracking-[0.5em] text-xl font-bold tabular-nums"
          />

          <Button type="submit" isLoading={loading} size="lg" className="w-full">
            <ShieldCheck className="w-4 h-4" />
            <span>Verify &amp; Activate Organization</span>
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="text-secondary hover:text-ink"
            >
              {t('← Back to registration details')}
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => void handleResend()}
              className="font-semibold text-accent-text hover:underline disabled:opacity-40"
            >
              {cooldown > 0 ? `${t('Resend OTP in')} ${cooldown}s` : t('Resend OTP')}
            </button>
          </div>
        </form>
      )}
      </div>
    </AuthShell>
  );
};
