import React, { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Info,
  Loader2,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { authService } from '@/services/auth.service';
import { useToastStore } from '@/store';
import { TenantRegistrationResponse, VerifyTenantEmailResponse } from '@/types';
import { extractErrorMessage, formatIndianMobileInput, validateIndianMobile } from '@/utils';
import {
  TRAMS_AUTH_COMPACT_INPUT_CLASS,
  TRAMS_AUTH_INPUT_CLASS,
  TRAMS_AUTH_LABEL_CLASS,
  TRAMS_AUTH_PRIMARY_BTN_CLASS,
  TramsAuthCardHeader,
  TramsBrandAuthShell,
} from './components/TramsBrandAuthShell';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [step, setStep] = useState<'form' | 'otp' | 'verified'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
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
    <TramsBrandAuthShell
      cardWrapperClassName="lg:mr-2 lg:w-[500px] xl:mr-4 xl:w-[560px]"
      cardMaxWidthClassName="max-w-[580px]"
      allowCardScroll
      compactCardPadding
      compactMobilePreview
    >
      <TramsAuthCardHeader
        compact
        icon={
          step === 'form' ? (
            <Building2 className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />
          ) : step === 'otp' ? (
            <MailCheck className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-6 w-6 stroke-[1.9]" aria-hidden="true" />
          )
        }
        title={
          step === 'form'
            ? t('Register Organization')
            : step === 'otp'
              ? t('Verify Owner Email')
              : t('Organization Verified')
        }
        subtitle={
          step === 'form'
            ? t('Company & owner account details')
            : step === 'otp'
              ? `${t('6-digit OTP sent to')} ${form.ownerEmail}`
              : t('Save your Tenant Code below')
        }
        badge={step === 'form' ? '1 / 2' : step === 'otp' ? '2 / 2' : t('Done')}
      />

      {infoMsg && (
        <div
          role="status"
          className="mb-3 flex items-start gap-2.5 rounded-[10px] border border-accent-border bg-accent-soft px-3 py-2 text-[12px] font-medium text-accent-text"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{t(infoMsg)}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-2.5 rounded-[10px] border border-danger/35 bg-danger/10 px-3 py-2 text-[12px] font-medium text-danger-text"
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
                step === 'form'
                  ? t('Creating organization workspace...')
                  : t('Activating organization...')
              }
            />
          </div>
        )}

        {step === 'form' ? (
          <form
            noValidate
            onSubmit={(e) => void handleRegister(e)}
            className="grid grid-cols-1 gap-x-3.5 gap-y-2.5 sm:grid-cols-2"
          >
            <div className="space-y-1">
              <label htmlFor="reg-business-name" className="block text-[12px] font-bold text-heading">
                {t('Business Name')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-business-name"
                required
                maxLength={150}
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="Sri Murugan Tractor Works"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-company-email" className="block text-[12px] font-bold text-heading">
                {t('Company Email')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-company-email"
                type="email"
                required
                maxLength={150}
                value={form.companyEmail}
                onChange={(e) => setForm({ ...form, companyEmail: e.target.value })}
                placeholder="info@company.com"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-company-phone" className="block text-[12px] font-bold text-heading">
                {t('Company Phone')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-company-phone"
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                value={form.companyPhoneNo}
                onChange={(e) =>
                  setForm({ ...form, companyPhoneNo: formatIndianMobileInput(e.target.value) })
                }
                placeholder="e.g. 9876543210"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-address" className="block text-[12px] font-bold text-heading">
                {t('Address')}
              </label>
              <input
                id="reg-address"
                maxLength={255}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="City / HQ address"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-owner-name" className="block text-[12px] font-bold text-heading">
                {t('Owner Full Name')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-owner-name"
                required
                maxLength={150}
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                placeholder="Kavin Kumar"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-owner-email" className="block text-[12px] font-bold text-heading">
                {t('Owner Email (Login ID)')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-owner-email"
                type="email"
                required
                maxLength={150}
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                placeholder="owner@company.com"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-owner-phone" className="block text-[12px] font-bold text-heading">
                {t('Owner Phone')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-owner-phone"
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                value={form.ownerPhoneNo}
                onChange={(e) =>
                  setForm({ ...form, ownerPhoneNo: formatIndianMobileInput(e.target.value) })
                }
                placeholder="e.g. 9876543210"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-alt-phone" className="block text-[12px] font-bold text-heading">
                {t('Alternate Phone')}
              </label>
              <input
                id="reg-alt-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.alternatePhoneNo}
                onChange={(e) =>
                  setForm({ ...form, alternatePhoneNo: formatIndianMobileInput(e.target.value) })
                }
                placeholder="Optional (10-digit mobile)"
                className={TRAMS_AUTH_COMPACT_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-password" className="block text-[12px] font-bold text-heading">
                {t('Password')} <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 characters"
                  className={cn(TRAMS_AUTH_COMPACT_INPUT_CLASS, 'pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-heading"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-confirm-password" className="block text-[12px] font-bold text-heading">
                {t('Confirm Password')} <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className={cn(TRAMS_AUTH_COMPACT_INPUT_CLASS, 'pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-secondary transition-colors hover:bg-subtle hover:text-heading"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 mt-1.5 flex flex-col gap-3 border-t border-line pt-3.5">
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={reduce || loading ? undefined : { y: -1 }}
                whileTap={reduce || loading ? undefined : { scale: 0.985, y: 0 }}
                style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
                className={cn(TRAMS_AUTH_PRIMARY_BTN_CLASS, 'h-11 text-[14px]')}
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
                    <span className="relative z-10">{t('Creating...')}</span>
                  </>
                ) : (
                  <>
                    <span className="relative z-10">{t('Create & Send Email OTP')}</span>
                    <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </>
                )}
              </motion.button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <Link
                  to={ROUTES.LOGIN}
                  className="inline-flex items-center gap-1 font-medium text-secondary hover:text-heading"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  <span>{t('Already active? Sign in')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMsg('');
                    setCooldown(0);
                    setStep('otp');
                  }}
                  className="inline-flex items-center font-bold text-accent-text hover:underline"
                >
                  {t('Verify pending OTP →')}
                </button>
              </div>
            </div>
          </form>
        ) : step === 'otp' ? (
          <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4 py-1">
            {registeredTenant?.tenantCode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-success/30 bg-success/10 p-3">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold text-success-text">
                    {t('Auto-Generated Tenant Code')}
                  </p>
                  <p className="select-all break-all font-mono text-sm font-bold text-heading">
                    {registeredTenant.tenantCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyTenantCode(registeredTenant.tenantCode)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-heading shadow-sm transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent-text"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t('Copy Tenant Code')}</span>
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="reg-otp-email" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('Owner Email')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-otp-email"
                type="email"
                required
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                placeholder="owner@company.com"
                className={TRAMS_AUTH_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-otp-code" className={TRAMS_AUTH_LABEL_CLASS}>
                {t('6-Digit Verification OTP')} <span className="text-danger">*</span>
              </label>
              <input
                id="reg-otp-code"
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
                  <ShieldCheck className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{t('Verify & Activate Organization')}</span>
                </>
              )}
            </motion.button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="inline-flex items-center py-1 font-medium text-secondary hover:text-heading"
              >
                {t('← Back to registration details')}
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => void handleResend()}
                className="inline-flex items-center py-1 font-bold text-accent-text hover:underline disabled:opacity-40"
              >
                {cooldown > 0 ? `${t('Resend OTP in')} ${cooldown}s` : t('Resend OTP')}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 py-1">
            <div className="space-y-3 rounded-[14px] border border-success/30 bg-success/10 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-success-text">
                    {t('Auto-Generated Tenant Code')}
                  </p>
                  <p className="mt-1 select-all break-all font-mono text-lg font-bold tracking-wider text-heading sm:text-xl">
                    {verifiedTenant?.tenantCode || registeredTenant?.tenantCode || '-'}
                  </p>
                </div>
                {(verifiedTenant?.tenantCode || registeredTenant?.tenantCode) && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyTenantCode(
                        verifiedTenant?.tenantCode || registeredTenant?.tenantCode || ''
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-heading shadow-sm transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent-text"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('Copy Tenant Code')}</span>
                  </button>
                )}
              </div>

              <div className="space-y-1 border-t border-success/20 pt-2.5 text-[12.5px] text-ink">
                {(verifiedTenant?.businessName ||
                  registeredTenant?.businessName ||
                  form.businessName) && (
                  <p className="break-words">
                    <span className="text-secondary">{t('Organization')}: </span>
                    <span className="font-bold text-heading">
                      {verifiedTenant?.businessName ||
                        registeredTenant?.businessName ||
                        form.businessName}
                    </span>
                  </p>
                )}
                {(verifiedTenant?.ownerEmail || form.ownerEmail) && (
                  <p className="break-all">
                    <span className="text-secondary">{t('Owner Email')}: </span>
                    <span className="font-bold text-heading">
                      {verifiedTenant?.ownerEmail || form.ownerEmail}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <motion.button
              type="button"
              whileHover={reduce ? undefined : { y: -1 }}
              whileTap={reduce ? undefined : { scale: 0.985, y: 0 }}
              style={{ boxShadow: '0 10px 22px -8px rgb(var(--trams-accent) / 0.55)' }}
              onClick={() => navigate(ROUTES.LOGIN)}
              className={TRAMS_AUTH_PRIMARY_BTN_CLASS}
            >
              <ShieldCheck className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{t('Continue to Sign In')}</span>
              <ArrowRight className="relative z-10 h-4 w-4 stroke-[2.3] transition-transform duration-150 group-hover:translate-x-0.5" />
            </motion.button>
          </div>
        )}
      </div>
    </TramsBrandAuthShell>
  );
};
