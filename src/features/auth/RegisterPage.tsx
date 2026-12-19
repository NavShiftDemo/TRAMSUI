import React, { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Copy, MailCheck, ShieldCheck } from 'lucide-react';
import { AuthShell } from './components/AuthShell';
import { Button, Input } from '@/components/ui';
import { Alert } from '@/components/feedback';
import { CarLoader } from '@/components/CarLoader';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { isDarkTheme, usePreferencesStore, useToastStore } from '@/store';
import { TenantRegistrationResponse, VerifyTenantEmailResponse } from '@/types';
import { extractErrorMessage, formatIndianMobileInput, validateIndianMobile } from '@/utils';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));

  const [step, setStep] = useState<'form' | 'otp' | 'verified'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [registeredTenant, setRegisteredTenant] = useState<TenantRegistrationResponse | null>(null);
  const [verifiedTenant, setVerifiedTenant] = useState<VerifyTenantEmailResponse | null>(null);

  const handleCopyTenantCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toastSuccess(`${t('Copied Tenant Code')} ${code}`);
    } catch {
      toastError(t('Could not copy to clipboard.'));
    }
  };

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

    if (
      !form.businessName.trim() ||
      !form.companyEmail.trim() ||
      !form.companyPhoneNo.trim() ||
      !form.ownerName.trim() ||
      !form.ownerEmail.trim() ||
      !form.ownerPhoneNo.trim() ||
      !form.password
    ) {
      return setError('Please fill in all compulsory fields and fix highlighted errors.');
    }

    const companyPhoneErr = validateIndianMobile(form.companyPhoneNo);
    if (companyPhoneErr) {
      return setError(companyPhoneErr);
    }

    const ownerPhoneErr = validateIndianMobile(form.ownerPhoneNo);
    if (ownerPhoneErr) {
      return setError(ownerPhoneErr);
    }

    if (form.alternatePhoneNo.trim()) {
      const altPhoneErr = validateIndianMobile(form.alternatePhoneNo);
      if (altPhoneErr) {
        return setError(altPhoneErr);
      }
    }

    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters long.');
    }

    if (form.password !== form.confirmPassword) {
      return setError('Password and confirm password do not match.');
    }

    setLoading(true);
    try {
      const res = await authService.registerTenant(form);
      setRegisteredTenant(res.data ?? null);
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
      setVerifiedTenant(res.data ?? null);
      setInfoMsg('');
      setError('');
      setStep('verified');
      toastSuccess(res.message || 'Organization verified and activated!');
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
      if (res.data) setRegisteredTenant(res.data);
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
      <div className="flex items-start sm:items-center justify-between gap-2.5 pb-3.5 mb-3.5 border-b border-line">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg bg-accent text-accent-ink flex items-center justify-center shrink-0">
            {step === 'form' ? (
              <Building2 className="w-4 h-4" />
            ) : step === 'otp' ? (
              <MailCheck className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-heading leading-snug break-words">
              {step === 'form'
                ? t('Organization & Owner Setup')
                : step === 'otp'
                  ? t('Verify Owner Email')
                  : t('Organization Verified')}
            </h2>
            <p className="text-xs text-secondary leading-relaxed break-words mt-0.5">
              {step === 'form'
                ? t('Step 1 of 2 — Enter organization and primary owner account details')
                : step === 'otp'
                  ? `${t('Step 2 of 2 — Enter the 6-digit OTP sent to')} ${form.ownerEmail}`
                  : t('Your organization workspace is now active. Save your auto-generated Tenant Code below before signing in.')}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-subtle text-ink border border-line text-xs font-medium whitespace-nowrap shrink-0 tabular-nums">
          {step === 'form' ? '1 / 2' : step === 'otp' ? '2 / 2' : t('Done')}
        </span>
      </div>

      {infoMsg && <div className="mb-3"><Alert type="info" message={infoMsg} /></div>}
      {error && <div className="mb-3"><Alert type="error" message={error} /></div>}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-surface/90 p-4">
            <CarLoader
              dark={isDark}
              accentColor="rgb(var(--trams-accent))"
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
        <form noValidate onSubmit={(e) => void handleRegister(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5 gap-y-2.5">
          <Input
            compact
            label="Business Name"
            required
            maxLength={150}
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            placeholder="NavShift Logistics Pvt Ltd"
          />
          <Input
            compact
            label="Company Email"
            type="email"
            required
            maxLength={150}
            value={form.companyEmail}
            onChange={(e) => setForm({ ...form, companyEmail: e.target.value })}
            placeholder="info@company.com"
          />
          <Input
            compact
            label="Company Phone"
            type="tel"
            inputMode="numeric"
            required
            maxLength={10}
            value={form.companyPhoneNo}
            onChange={(e) => setForm({ ...form, companyPhoneNo: formatIndianMobileInput(e.target.value) })}
            placeholder="e.g. 9876543210"
          />
          <Input
            compact
            label="Owner Full Name"
            required
            maxLength={150}
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            placeholder="Kavin Kumar"
          />
          <Input
            compact
            label="Owner Email (Login ID)"
            type="email"
            required
            maxLength={150}
            value={form.ownerEmail}
            onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
            placeholder="owner@company.com"
          />
          <Input
            compact
            label="Owner Phone"
            type="tel"
            inputMode="numeric"
            required
            maxLength={10}
            value={form.ownerPhoneNo}
            onChange={(e) => setForm({ ...form, ownerPhoneNo: formatIndianMobileInput(e.target.value) })}
            placeholder="e.g. 9876543210"
          />
          <Input
            compact
            label="Alternate Phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={form.alternatePhoneNo}
            onChange={(e) => setForm({ ...form, alternatePhoneNo: formatIndianMobileInput(e.target.value) })}
            placeholder="Optional (10-digit mobile)"
          />
          <Input
            compact
            label="Address"
            maxLength={255}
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
              <Link to={ROUTES.LOGIN} className="inline-flex items-center py-1.5 font-medium text-secondary hover:text-ink">
                {t('Already active? Sign in')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMsg('');
                  setCooldown(0);
                  setStep('otp');
                }}
                className="inline-flex items-center py-1.5 font-semibold text-accent-text hover:underline"
              >
                {t('Verify pending OTP →')}
              </button>
            </div>
            <Button type="submit" isLoading={loading} className="w-full sm:w-auto">
              Create &amp; Send Email OTP
            </Button>
          </div>
        </form>
      ) : step === 'otp' ? (
        <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4 max-w-md mx-auto py-2">
          {registeredTenant?.tenantCode && (
            <div className="rounded-xl border border-success/30 bg-success/10 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-success-text">
                  {t('Auto-Generated Tenant Code')}
                </p>
                <p className="font-mono text-sm font-bold text-heading select-all break-all">
                  {registeredTenant.tenantCode}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleCopyTenantCode(registeredTenant.tenantCode)}
                className="shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{t('Copy Tenant Code')}</span>
              </Button>
            </div>
          )}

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
            inputMode="numeric"
            maxLength={6}
            required
            enableVoice={false}
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="text-center tracking-[0.35em] sm:tracking-[0.5em] text-xl font-bold tabular-nums"
          />

          <Button type="submit" isLoading={loading} size="lg" className="w-full">
            <ShieldCheck className="w-4 h-4" />
            <span>Verify &amp; Activate Organization</span>
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="inline-flex items-center py-1.5 text-secondary hover:text-ink"
            >
              {t('← Back to registration details')}
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => void handleResend()}
              className="inline-flex items-center py-1.5 font-semibold text-accent-text hover:underline disabled:opacity-40"
            >
              {cooldown > 0 ? `${t('Resend OTP in')} ${cooldown}s` : t('Resend OTP')}
            </button>
          </div>
        </form>
      ) : (
        <div className="max-w-md mx-auto py-2 space-y-4">
          <div className="rounded-xl border border-success/30 bg-success/10 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-success-text">
                  {t('Auto-Generated Tenant Code')}
                </p>
                <p className="mt-1 font-mono text-lg sm:text-xl font-bold text-heading tracking-wider select-all break-all">
                  {verifiedTenant?.tenantCode || registeredTenant?.tenantCode || '-'}
                </p>
              </div>
              {(verifiedTenant?.tenantCode || registeredTenant?.tenantCode) && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void handleCopyTenantCode(
                      verifiedTenant?.tenantCode || registeredTenant?.tenantCode || ''
                    )
                  }
                  className="shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t('Copy Tenant Code')}</span>
                </Button>
              )}
            </div>

            <div className="pt-2 border-t border-success/20 text-xs text-ink space-y-1">
              {(verifiedTenant?.businessName || registeredTenant?.businessName || form.businessName) && (
                <p className="break-words">
                  <span className="text-secondary">{t('Organization')}: </span>
                  <span className="font-semibold text-heading">
                    {verifiedTenant?.businessName || registeredTenant?.businessName || form.businessName}
                  </span>
                </p>
              )}
              {(verifiedTenant?.ownerEmail || form.ownerEmail) && (
                <p className="break-all">
                  <span className="text-secondary">{t('Owner Email')}: </span>
                  <span className="font-semibold text-heading">
                    {verifiedTenant?.ownerEmail || form.ownerEmail}
                  </span>
                </p>
              )}
            </div>
          </div>

          <Button type="button" size="lg" className="w-full" onClick={() => navigate(ROUTES.LOGIN)}>
            <ShieldCheck className="w-4 h-4" />
            <span>{t('Continue to Sign In')}</span>
          </Button>
        </div>
      )}
      </div>
    </AuthShell>
  );
};
