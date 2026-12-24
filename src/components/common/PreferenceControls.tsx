import React, { useEffect, useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Globe,
  KeyRound,
  LogOut,
  Mic,
  Palette,
  User as UserIcon,
} from 'lucide-react';
import { resolveThemeDefinition } from '@/constants';
import { APP_LANGUAGES } from '@/i18n/translations';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { tenantsService } from '@/services/modules.service';
import { useCacheStore, usePreferencesStore, useToastStore } from '@/store';
import { AppLanguage, TenantDto, VoiceLanguage } from '@/types';
import { extractErrorMessage, formatIndianMobileInput, validateIndianMobile } from '@/utils';
import { Button, Input, Modal } from '../ui';
import { Alert } from '../feedback';
import { ThemeSelectorPanel, useFloatingPopover } from './ThemeSelectorPanel';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface PreferenceControlsProps {
  variant?: 'header' | 'glass';
  publicOnly?: boolean;
  mode?: 'inline' | 'accountMenu';
  cachedErrorCount?: number;
  onNavigateErrors?: () => void;
  onLogout?: () => void;
}

export const PreferenceControls: React.FC<PreferenceControlsProps> = ({
  variant = 'header',
  publicOnly = false,
  mode = 'inline',
  cachedErrorCount = 0,
  onNavigateErrors,
  onLogout,
}) => {
  const { user, activeTenantId, setActiveTenantId, isActiveSystemDeveloper, hasRole, setUser } =
    useAuth();
  const { language, setLanguage, t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const voiceLang = usePreferencesStore((s) => s.voiceLang);
  const setVoiceLang = usePreferencesStore((s) => s.setVoiceLang);
  const toastSuccess = useToastStore((s) => s.success);

  const canSwitchTenant = !publicOnly && isActiveSystemDeveloper();
  const canManageOwnOrg =
    !publicOnly &&
    hasRole('Owner') &&
    !isActiveSystemDeveloper() &&
    Boolean(user?.tenantId && user.tenantId > 0);
  const cachedTenants = useCacheStore(
    (s) => s.entries['lookup:tenants']?.data as TenantDto[] | undefined
  );
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const [localTenants, setLocalTenants] = useState<TenantDto[]>([]);
  const tenants = cachedTenants ?? localTenants;

  const accountPopover = useFloatingPopover(328);
  const themePopover = useFloatingPopover(336);
  const voiceSelectId = useId();
  const langSelectId = useId();
  const tenantSelectId = useId();

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  const [orgOpen, setOrgOpen] = useState(false);
  const [orgLoading, setOrgLoading] = useState(false);
  const [orgSubmitting, setOrgSubmitting] = useState(false);
  const [orgError, setOrgError] = useState('');
  const [orgRecord, setOrgRecord] = useState<TenantDto | null>(null);
  const [orgBusinessName, setOrgBusinessName] = useState('');
  const [orgCompanyEmail, setOrgCompanyEmail] = useState('');
  const [orgCompanyPhone, setOrgCompanyPhone] = useState('');

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdError('');
  };

  const closePasswordModal = () => {
    if (pwdSubmitting) return;
    setPwdOpen(false);
    resetPasswordForm();
  };

  const openOrganizationModal = async () => {
    if (!user?.tenantId) return;
    accountPopover.setOpen(false);
    setOrgError('');
    setOrgBusinessName(user.tenantName || '');
    setOrgCompanyEmail('');
    setOrgCompanyPhone('');
    setOrgRecord(null);
    setOrgOpen(true);
    setOrgLoading(true);
    try {
      const tenant = await tenantsService.getById(user.tenantId);
      setOrgRecord(tenant);
      setOrgBusinessName(tenant.businessName || user.tenantName || '');
      setOrgCompanyEmail(tenant.companyEmail || '');
      setOrgCompanyPhone(tenant.companyPhoneNo || '');
    } catch (err) {
      setOrgError(extractErrorMessage(err, 'Could not load organization details.'));
    } finally {
      setOrgLoading(false);
    }
  };

  const closeOrganizationModal = () => {
    if (orgSubmitting) return;
    setOrgOpen(false);
    setOrgError('');
  };

  useEffect(() => {
    if (!canSwitchTenant || cachedTenants !== undefined) return;
    let active = true;
    void getOrFetch('lookup:tenants', () => tenantsService.getAllCatalog())
      .then((items) => {
        if (active) setLocalTenants(items);
      })
      .catch(() => {
        // Keep silent if tenant catalog fails temporarily
      });
    return () => {
      active = false;
    };
  }, [canSwitchTenant, cachedTenants, getOrFetch]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError('');

    if (!currentPassword) {
      setPwdError(t('Enter your current password.'));
      return;
    }
    if (newPassword.length < 8) {
      setPwdError(t('New password must be at least 8 characters long.'));
      return;
    }
    if (newPassword === currentPassword) {
      setPwdError(t('New password must be different from your current password.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError(t('New password and confirmation password do not match.'));
      return;
    }

    setPwdSubmitting(true);
    try {
      const res = await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      toastSuccess(res.message || 'Password updated successfully.');
      setPwdOpen(false);
      resetPasswordForm();
    } catch (err) {
      setPwdError(extractErrorMessage(err, 'Failed to update password.'));
    } finally {
      setPwdSubmitting(false);
    }
  };

  const handleOrganizationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.tenantId || orgLoading) return;
    setOrgError('');

    const trimmedName = orgBusinessName.trim();
    const trimmedEmail = orgCompanyEmail.trim();
    const trimmedPhone = orgCompanyPhone.trim();

    if (!trimmedName) {
      setOrgError(t('Business Name is required.'));
      return;
    }
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      setOrgError(t('Enter a valid email address.'));
      return;
    }
    const phoneErr = validateIndianMobile(trimmedPhone);
    if (phoneErr) {
      setOrgError(t(phoneErr));
      return;
    }

    setOrgSubmitting(true);
    try {
      const res = await tenantsService.update(user.tenantId, {
        businessName: trimmedName,
        companyEmail: trimmedEmail || null,
        companyPhoneNo: trimmedPhone || null,
        isActive: orgRecord?.isActive ?? true,
      });
      const nextName = res.data?.businessName || trimmedName;
      if (nextName !== user.tenantName) {
        setUser({ ...user, tenantName: nextName });
      }
      invalidateCache('lookup:tenants');
      toastSuccess(res.message || 'Organization details updated successfully.');
      setOrgOpen(false);
    } catch (err) {
      setOrgError(extractErrorMessage(err, 'Failed to update organization details.'));
    } finally {
      setOrgSubmitting(false);
    }
  };

  const isGlass = variant === 'glass';
  const controlBtnClass = isGlass
    ? 'inline-flex items-center justify-center min-h-[34px] gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-active hover:text-sidebar-text transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
    : 'inline-flex items-center justify-center min-h-[34px] gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-surface text-ink border border-line hover:bg-elevated hover:border-line-strong transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

  const currentThemeObj = resolveThemeDefinition(theme);

  const passwordModal = !publicOnly && (
    <Modal
      isOpen={pwdOpen}
      onClose={closePasswordModal}
      closeOnBackdropClick={!pwdSubmitting}
      title={t('Change Password')}
      subtitle={t('Update your workspace account password')}
      size="sm"
      isLoading={pwdSubmitting}
      loadingLabel={t('Updating password...')}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={closePasswordModal}
            disabled={pwdSubmitting}
            className="w-full sm:w-auto"
          >
            {t('Cancel')}
          </Button>
          <Button
            type="submit"
            form="trams-change-password-form"
            isLoading={pwdSubmitting}
            className="w-full sm:w-auto"
          >
            {pwdSubmitting ? t('Updating...') : t('Update Password')}
          </Button>
        </>
      }
    >
      <form
        id="trams-change-password-form"
        noValidate
        onSubmit={(e) => void handlePasswordSubmit(e)}
        className="space-y-4"
      >
        {pwdError && <Alert type="error" message={pwdError} />}
        <Input
          label="Current Password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Enter current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <Input
          label="New Password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Min 8 characters"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <Input
          label="Confirm New Password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Repeat new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </form>
    </Modal>
  );

  const resolvedOrgCode = orgRecord?.tenantCode || user?.tenantCode || '';

  const orgModal = canManageOwnOrg && (
    <Modal
      isOpen={orgOpen}
      onClose={closeOrganizationModal}
      closeOnBackdropClick={!orgSubmitting}
      title={t('Organization Details')}
      subtitle={t('Update your business and contact details')}
      size="md"
      isLoading={orgLoading || orgSubmitting}
      loadingLabel={orgLoading ? t('Loading organization details...') : t('Saving changes...')}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={closeOrganizationModal}
            disabled={orgSubmitting}
            className="w-full sm:w-auto"
          >
            {t('Cancel')}
          </Button>
          <Button
            type="submit"
            form="trams-owner-organization-form"
            isLoading={orgSubmitting}
            disabled={orgLoading}
            className="w-full sm:w-auto"
          >
            {orgSubmitting ? t('Updating...') : t('Save Changes')}
          </Button>
        </>
      }
    >
      <form
        id="trams-owner-organization-form"
        noValidate
        onSubmit={(e) => void handleOrganizationSubmit(e)}
        className="space-y-4"
      >
        {orgError && <Alert type="error" message={orgError} />}

        {resolvedOrgCode && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-elevated px-3 py-2 text-xs">
            <span className="font-medium text-secondary">{t('Tenant Code')}</span>
            <span className="font-mono font-semibold text-heading">{resolvedOrgCode}</span>
          </div>
        )}

        <Input
          label="Business Name"
          type="text"
          required
          maxLength={150}
          placeholder="e.g. Sri Murugan Transport"
          value={orgBusinessName}
          onChange={(e) => setOrgBusinessName(e.target.value)}
        />

        <Input
          label="Company Email"
          type="email"
          maxLength={150}
          placeholder="e.g. info@murugan.com"
          value={orgCompanyEmail}
          onChange={(e) => setOrgCompanyEmail(e.target.value)}
        />

        <Input
          label="Company Phone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="e.g. 9876543210"
          value={orgCompanyPhone}
          onChange={(e) => setOrgCompanyPhone(formatIndianMobileInput(e.target.value))}
        />
      </form>
    </Modal>
  );

  if (mode === 'accountMenu' && !publicOnly) {
    return (
      <>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Dedicated Top-Bar Theme Icon Button */}
          <div className="relative">
            <button
              ref={themePopover.triggerRef}
              type="button"
              onClick={() => {
                accountPopover.setOpen(false);
                themePopover.setOpen((v) => !v);
              }}
              title={`${t('Theme')}: ${t(currentThemeObj.label)}`}
              aria-label={`${t('Theme')}: ${t(currentThemeObj.label)}`}
              aria-haspopup="dialog"
              aria-expanded={themePopover.open}
              className={`relative w-9 h-9 inline-flex items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isGlass
                  ? 'bg-sidebar-hover border-sidebar-border text-sidebar-text hover:bg-sidebar-active'
                  : themePopover.open
                    ? 'bg-accent-soft border-accent text-accent-text'
                    : 'bg-surface border-line text-heading hover:bg-elevated hover:border-line-strong'
              }`}
            >
              <Palette className={`w-4 h-4 ${isGlass ? 'text-sidebar-active-icon' : 'text-accent-text'}`} />
              <span
                className="absolute bottom-1 right-1 w-2 h-2 rounded-full ring-1 ring-surface"
                style={{ backgroundColor: currentThemeObj.swatch }}
                aria-hidden="true"
              />
            </button>

            {themePopover.open &&
              themePopover.pos &&
              createPortal(
                <div
                  ref={themePopover.popoverRef}
                  role="dialog"
                  aria-label={t('Theme')}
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
                  className="bg-surface border border-line rounded-xl shadow-lg p-3.5 z-[70] text-ink overflow-y-auto"
                >
                  <ThemeSelectorPanel theme={theme} onSelect={setTheme} t={t} />
                </div>,
                document.body
              )}
          </div>

          {/* User Account & Preferences Menu */}
          <div className="relative">
            <button
              ref={accountPopover.triggerRef}
              type="button"
              onClick={() => {
                themePopover.setOpen(false);
                accountPopover.setOpen((v) => !v);
              }}
              aria-label={t('Account & Preferences')}
              aria-haspopup="dialog"
              aria-expanded={accountPopover.open}
              className={`inline-flex items-center gap-2.5 px-2 py-1 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isGlass
                  ? 'hover:bg-sidebar-hover text-sidebar-text'
                  : 'hover:bg-elevated text-ink'
              }`}
            >
              <div className="hidden sm:flex items-center gap-1.5 text-[13px] max-w-[210px] truncate">
                <span className={isGlass ? 'text-sidebar-muted' : 'text-secondary'}>
                  {t('Welcome')} -
                </span>
                <span
                  className={`font-semibold truncate ${
                    isGlass ? 'text-sidebar-active-icon' : 'text-accent-text'
                  }`}
                >
                  {user?.name || t('Operator')}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    accountPopover.open ? 'rotate-180' : ''
                  } ${isGlass ? 'text-sidebar-muted' : 'text-secondary'}`}
                />
              </div>

              <div
                className={`relative w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 ${
                  isGlass
                    ? 'bg-sidebar-active border-sidebar-border text-sidebar-text'
                    : 'bg-elevated border-line-strong text-heading'
                }`}
              >
                <UserIcon className="w-4 h-4" />
                {cachedErrorCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-warning ring-2 ring-surface"
                    aria-hidden="true"
                  />
                )}
              </div>
            </button>

            {accountPopover.open &&
              accountPopover.pos &&
              createPortal(
                <div
                  ref={accountPopover.popoverRef}
                  role="dialog"
                  aria-label={t('Account & Preferences')}
                  style={{
                    position: 'fixed',
                    top: accountPopover.pos.openUp ? undefined : accountPopover.pos.top,
                    bottom: accountPopover.pos.openUp
                      ? window.innerHeight - accountPopover.pos.top
                      : undefined,
                    left: accountPopover.pos.left,
                    width: accountPopover.pos.width,
                    maxHeight: accountPopover.pos.maxHeight,
                  }}
                  className="bg-surface border border-line rounded-xl shadow-lg p-3.5 z-[70] space-y-3 text-ink overflow-y-auto"
                >
                  {/* User Identity Header */}
                  <div className="pb-2.5 border-b border-line space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-heading truncate">
                        {user?.name || t('User')}
                      </p>
                      {user?.tenantCode && (
                        <span className="px-2 py-0.5 rounded bg-subtle border border-line font-mono text-[11px] font-medium text-secondary shrink-0">
                          {user.tenantCode}
                        </span>
                      )}
                    </div>
                    {user?.email && (
                      <p className="text-xs text-secondary truncate">{user.email}</p>
                    )}
                    <p className="text-[11px] text-secondary truncate">
                      {user?.tenantName || t('NavShift System')}
                      {user?.roles?.length ? ` • ${user.roles.map((r) => t(r)).join(', ')}` : ''}
                    </p>
                  </div>

                  {/* Developer Tenant Override */}
                  {canSwitchTenant && (
                    <div className="space-y-1">
                      <label
                        htmlFor={tenantSelectId}
                        className="flex items-center gap-1.5 text-xs font-medium text-secondary"
                      >
                        <Building2 className="w-3.5 h-3.5 text-accent-text" />
                        <span>{t('Switch Tenant')}</span>
                      </label>
                      <select
                        id={tenantSelectId}
                        value={activeTenantId === null ? '' : String(activeTenantId)}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setActiveTenantId(raw === '' ? null : Number(raw));
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-[13px] font-medium bg-input-bg border border-input-border text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="">
                          {user?.tenantName ? `${user.tenantName} (${t('Home')})` : t('Default Tenant')}
                        </option>
                        <option value="0">{t('All Tenants (System)')}</option>
                        {tenants.map((tenant) => (
                          <option key={tenant.tenantId} value={String(tenant.tenantId)}>
                            #{tenant.tenantId} · {tenant.businessName} ({tenant.tenantCode})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Language & Voice Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor={langSelectId}
                        className="flex items-center gap-1.5 text-xs font-medium text-secondary"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{t('Language')}</span>
                      </label>
                      <select
                        id={langSelectId}
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                        className="w-full px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-input-bg border border-input-border text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      >
                        {APP_LANGUAGES.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.nativeLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={voiceSelectId}
                        className="flex items-center gap-1.5 text-xs font-medium text-secondary"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{t('Voice language')}</span>
                      </label>
                      <select
                        id={voiceSelectId}
                        value={voiceLang}
                        onChange={(e) => setVoiceLang(e.target.value as VoiceLanguage)}
                        className="w-full px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-input-bg border border-input-border text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="auto">{t('Auto (App Language)')}</option>
                        <option value="en-IN">English (IN)</option>
                        <option value="ta-IN">தமிழ்</option>
                        <option value="hi-IN">हिन्दी</option>
                      </select>
                    </div>
                  </div>

                  {/* Account Actions */}
                  <div className="pt-2 border-t border-line space-y-1.5">
                    {cachedErrorCount > 0 && onNavigateErrors && (
                      <button
                        type="button"
                        onClick={() => {
                          accountPopover.setOpen(false);
                          onNavigateErrors();
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium bg-warning/15 text-warning-text border border-warning/35 hover:bg-warning/25 transition-colors"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('UI Error Cache')}</span>
                        </span>
                        <span className="font-bold tabular-nums">{cachedErrorCount}</span>
                      </button>
                    )}

                    {canManageOwnOrg && (
                      <button
                        type="button"
                        onClick={() => void openOrganizationModal()}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-ink hover:bg-elevated transition-colors"
                      >
                        <Building2 className="w-4 h-4 text-secondary shrink-0" />
                        <span>{t('Organization Details')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        accountPopover.setOpen(false);
                        setPwdOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-ink hover:bg-elevated transition-colors"
                    >
                      <KeyRound className="w-4 h-4 text-secondary shrink-0" />
                      <span>{t('Change Password')}</span>
                    </button>

                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          accountPopover.setOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-danger-text hover:bg-danger/10 transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{t('Sign Out')}</span>
                      </button>
                    )}
                  </div>
                </div>,
                document.body
              )}
          </div>
        </div>

        {passwordModal}
        {orgModal}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {canSwitchTenant && (
          <div className="relative flex items-center">
            <Building2 className="w-3.5 h-3.5 text-accent-text absolute left-2.5 pointer-events-none" />
            <select
              aria-label={t('Switch Tenant')}
              title={t('Switch Tenant')}
              value={activeTenantId === null ? '' : String(activeTenantId)}
              onChange={(e) => {
                const raw = e.target.value;
                setActiveTenantId(raw === '' ? null : Number(raw));
              }}
              className="pl-7 pr-6 min-h-[34px] py-1.5 rounded-lg text-[13px] font-medium bg-accent-soft/70 text-accent-text border border-accent-border hover:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 max-w-[140px] min-[400px]:max-w-[180px] sm:max-w-[230px] truncate"
            >
              <option value="">
                {user?.tenantName ? `${user.tenantName} (${t('Home')})` : t('Default Tenant')}
              </option>
              <option value="0">{t('All Tenants (System)')}</option>
              {tenants.map((tenant) => (
                <option key={tenant.tenantId} value={String(tenant.tenantId)}>
                  #{tenant.tenantId} · {tenant.businessName} ({tenant.tenantCode})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="relative flex items-center">
          <Globe
            className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${
              isGlass ? 'text-sidebar-muted' : 'text-secondary'
            }`}
          />
          <select
            aria-label={t('Language')}
            title={t('Language')}
            value={language}
            onChange={(e) => setLanguage(e.target.value as AppLanguage)}
            className={`pl-7 pr-6 min-h-[34px] py-1.5 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-accent/30 transition ${
              isGlass
                ? 'bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-active [&>option]:bg-sidebar-surface [&>option]:text-sidebar-text'
                : 'bg-surface text-ink border border-line hover:bg-elevated hover:border-line-strong'
            }`}
          >
            {APP_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <button
            ref={themePopover.triggerRef}
            type="button"
            onClick={() => themePopover.setOpen((v) => !v)}
            className={controlBtnClass}
            title={t('Theme')}
            aria-label={t('Theme')}
            aria-haspopup="dialog"
            aria-expanded={themePopover.open}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span
              className="w-2.5 h-2.5 rounded-full border border-obsidian/30 shrink-0"
              style={{ backgroundColor: currentThemeObj.swatch }}
            />
            <span className="hidden xl:inline">{t(currentThemeObj.label)}</span>
          </button>

          {themePopover.open &&
            themePopover.pos &&
            createPortal(
              <div
                ref={themePopover.popoverRef}
                role="dialog"
                aria-label={t('Theme')}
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
                className="bg-surface border border-line rounded-xl shadow-lg p-3 z-[70] space-y-3 text-ink overflow-y-auto"
              >
                <ThemeSelectorPanel theme={theme} onSelect={setTheme} t={t} />

                <div className="pt-2.5 border-t border-line">
                  <label
                    htmlFor={voiceSelectId}
                    className="flex items-center gap-1.5 text-xs font-medium text-secondary mb-1.5"
                  >
                    <Mic className="w-3 h-3" />
                    <span>{t('Voice language')}</span>
                  </label>
                  <select
                    id={voiceSelectId}
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value as VoiceLanguage)}
                    className="w-full px-2.5 py-2 rounded-lg text-[13px] font-medium bg-input-bg border border-input-border text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="auto">{t('Auto (App Language)')}</option>
                    <option value="en-IN">English (India)</option>
                    <option value="ta-IN">தமிழ் (Tamil)</option>
                    <option value="hi-IN">हिन्दी (Hindi)</option>
                  </select>
                </div>
              </div>,
              document.body
            )}
        </div>

        {canManageOwnOrg && (
          <button
            type="button"
            onClick={() => void openOrganizationModal()}
            className={controlBtnClass}
            title={t('Organization Details')}
            aria-label={t('Organization Details')}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">{t('Organization Details')}</span>
          </button>
        )}

        {!publicOnly && (
          <button
            type="button"
            onClick={() => setPwdOpen(true)}
            className={controlBtnClass}
            title={t('Change Password')}
            aria-label={t('Change Password')}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">{t('Change Password')}</span>
          </button>
        )}
      </div>

      {passwordModal}
      {orgModal}
    </>
  );
};

export default PreferenceControls;
