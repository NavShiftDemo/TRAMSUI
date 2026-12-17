import React, { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Globe,
  KeyRound,
  LogOut,
  Mic,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { APP_LANGUAGES, APP_THEMES } from '@/i18n/translations';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { tenantsService } from '@/services/modules.service';
import { useCacheStore, usePreferencesStore, useToastStore } from '@/store';
import { AppLanguage, TenantDto, VoiceLanguage } from '@/types';
import { extractErrorMessage } from '@/utils';
import { Button, Input, Modal } from '../ui';
import { Alert } from '../feedback';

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
  const { user, activeTenantId, setActiveTenantId, isActiveSystemDeveloper } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const voiceLang = usePreferencesStore((s) => s.voiceLang);
  const setVoiceLang = usePreferencesStore((s) => s.setVoiceLang);
  const toastSuccess = useToastStore((s) => s.success);

  const canSwitchTenant = !publicOnly && isActiveSystemDeveloper();
  const cachedTenants = useCacheStore(
    (s) => s.entries['lookup:tenants']?.data as TenantDto[] | undefined
  );
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const [localTenants, setLocalTenants] = useState<TenantDto[]>([]);
  const tenants = cachedTenants ?? localTenants;

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const voiceSelectId = useId();
  const langSelectId = useId();
  const tenantSelectId = useId();

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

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

  const updateMenuPos = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(mode === 'accountMenu' ? 320 : 288, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 360 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      180,
      openUp ? rect.top - 12 : window.innerHeight - rect.bottom - 12
    );
    setMenuPos({
      top: openUp ? Math.max(8, rect.top - 8) : Math.min(window.innerHeight - 16, rect.bottom + 8),
      left,
      width,
      maxHeight,
      openUp,
    });
  };

  useEffect(() => {
    if (!menuOpen) return;
    updateMenuPos();

    const handleReposition = () => updateMenuPos();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen, mode]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError('');

    if (!currentPassword) {
      setPwdError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setPwdError('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation password do not match.');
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

  const isGlass = variant === 'glass';
  const controlBtnClass = isGlass
    ? 'inline-flex items-center justify-center min-h-[34px] gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-active hover:text-white transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
    : 'inline-flex items-center justify-center min-h-[34px] gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium bg-surface text-ink border border-line hover:bg-elevated hover:border-line-strong transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

  const currentThemeObj = APP_THEMES.find((item) => item.id === theme) || APP_THEMES[0];
  const lightThemes = APP_THEMES.filter((item) => item.mode === 'light');
  const darkThemes = APP_THEMES.filter((item) => item.mode === 'dark');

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

  if (mode === 'accountMenu' && !publicOnly) {
    return (
      <>
        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('Account & Preferences')}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className={`inline-flex items-center gap-2.5 px-2 py-1 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isGlass
                ? 'hover:bg-sidebar-hover text-white'
                : 'hover:bg-elevated text-ink'
            }`}
          >
            <div className="hidden sm:flex items-center gap-1.5 text-[13px] max-w-[210px] truncate">
              <span className={isGlass ? 'text-sidebar-muted' : 'text-secondary'}>
                {t('Welcome')} -
              </span>
              <span
                className={`font-semibold truncate ${
                  isGlass ? 'text-brand-lime' : 'text-accent-text'
                }`}
              >
                {user?.name || t('Operator')}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                } ${isGlass ? 'text-sidebar-muted' : 'text-secondary'}`}
              />
            </div>

            <div
              className={`relative w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 ${
                isGlass
                  ? 'bg-sidebar-active border-sidebar-border text-white'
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

          {menuOpen &&
            menuPos &&
            createPortal(
              <div
                ref={popoverRef}
                role="dialog"
                aria-label={t('Account & Preferences')}
                style={{
                  position: 'fixed',
                  top: menuPos.openUp ? undefined : menuPos.top,
                  bottom: menuPos.openUp ? window.innerHeight - menuPos.top : undefined,
                  left: menuPos.left,
                  width: menuPos.width,
                  maxHeight: menuPos.maxHeight,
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

                {/* Theme Toggle */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                    <Palette className="w-3.5 h-3.5" />
                    <span>{t('Theme')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {APP_THEMES.map((item) => {
                      const selected = item.id === theme;
                      const ModeIcon = item.mode === 'dark' ? Moon : Sun;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTheme(item.id)}
                          className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border transition ${
                            selected
                              ? 'bg-accent-soft border-accent-border text-accent-text font-semibold'
                              : 'bg-surface border-line text-ink hover:bg-elevated'
                          }`}
                        >
                          <ModeIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.mode === 'dark' ? t('Dark') : t('Light')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Account Actions */}
                <div className="pt-2 border-t border-line space-y-1.5">
                  {cachedErrorCount > 0 && onNavigateErrors && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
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

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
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
                        setMenuOpen(false);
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

        {passwordModal}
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
                ? 'bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-active [&>option]:bg-sidebar-surface [&>option]:text-white'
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
            ref={triggerRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={controlBtnClass}
            title={t('Theme')}
            aria-label={t('Theme')}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span
              className="w-2.5 h-2.5 rounded-full border border-obsidian/30 shrink-0"
              style={{ backgroundColor: currentThemeObj.swatch }}
            />
            <span className="hidden xl:inline">{t(currentThemeObj.label)}</span>
          </button>

          {menuOpen &&
            menuPos &&
            createPortal(
              <div
                ref={popoverRef}
                role="dialog"
                aria-label={t('Theme')}
                style={{
                  position: 'fixed',
                  top: menuPos.openUp ? undefined : menuPos.top,
                  bottom: menuPos.openUp ? window.innerHeight - menuPos.top : undefined,
                  left: menuPos.left,
                  width: menuPos.width,
                  maxHeight: menuPos.maxHeight,
                }}
                className="bg-surface border border-line rounded-xl shadow-lg p-3 z-[70] space-y-3 text-ink overflow-y-auto"
              >
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-heading">{t('Theme')}</p>
                  {[
                    { key: 'light', title: t('Light'), icon: Sun, items: lightThemes },
                    { key: 'dark', title: t('Dark'), icon: Moon, items: darkThemes },
                  ].map((group) => {
                    const GroupIcon = group.icon;
                    return (
                      <div key={group.key} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-secondary px-0.5">
                          <GroupIcon className="w-3 h-3" />
                          <span>{group.title}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {group.items.map((item) => {
                            const selected = item.id === theme;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setTheme(item.id)}
                                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium border transition ${
                                  selected
                                    ? 'bg-accent-soft border-accent-border text-accent-text font-semibold'
                                    : 'bg-surface border-line text-ink hover:bg-elevated'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="flex -space-x-1 shrink-0">
                                    <span
                                      className="w-3.5 h-3.5 rounded-full ring-2 ring-surface"
                                      style={{ backgroundColor: item.sidebarSwatch }}
                                    />
                                    <span
                                      className="w-3.5 h-3.5 rounded-full ring-2 ring-surface"
                                      style={{ backgroundColor: item.swatch }}
                                    />
                                  </span>
                                  <span className="truncate">{t(item.label)}</span>
                                </span>
                                {selected && <ShieldCheck className="w-3.5 h-3.5 text-accent-text shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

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
    </>
  );
};

export default PreferenceControls;
