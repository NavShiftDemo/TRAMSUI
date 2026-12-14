import React, { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Globe, KeyRound, Mic, Moon, Palette, ShieldCheck, Sun } from 'lucide-react';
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
}

export const PreferenceControls: React.FC<PreferenceControlsProps> = ({
  variant = 'header',
  publicOnly = false,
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

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [themePos, setThemePos] = useState<{ top: number; left: number; width: number; maxHeight: number; openUp: boolean } | null>(null);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const themePopoverRef = useRef<HTMLDivElement>(null);
  const voiceSelectId = useId();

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

  const updateThemePos = () => {
    const btn = themeBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(288, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 340 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, openUp ? rect.top - 14 : window.innerHeight - rect.bottom - 14);
    setThemePos({
      top: openUp ? Math.max(8, rect.top - 8) : Math.min(window.innerHeight - 16, rect.bottom + 8),
      left,
      width,
      maxHeight,
      openUp,
    });
  };

  useEffect(() => {
    if (!themeMenuOpen) return;
    updateThemePos();

    const handleReposition = () => updateThemePos();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setThemeMenuOpen(false);
        themeBtnRef.current?.focus();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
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
  }, [themeMenuOpen]);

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
    ? 'inline-flex items-center justify-center min-h-[38px] sm:min-h-[36px] gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-border/80 hover:text-white transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
    : 'inline-flex items-center justify-center min-h-[38px] sm:min-h-[36px] gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-subtle text-ink border border-line hover:bg-elevated hover:border-line-strong transition whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

  const currentThemeObj = APP_THEMES.find((item) => item.id === theme) || APP_THEMES[0];
  const lightThemes = APP_THEMES.filter((item) => item.mode === 'light');
  const darkThemes = APP_THEMES.filter((item) => item.mode === 'dark');

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Tenant Switcher (Strictly Active System Developer only) */}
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
              className="pl-7 pr-2 min-h-[38px] sm:min-h-[36px] py-1.5 rounded-xl text-xs font-medium bg-accent-soft text-accent-text border border-accent-border hover:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 max-w-[115px] min-[400px]:max-w-[165px] sm:max-w-[220px] truncate"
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

        {/* Language Selector (English / Tamil / Hindi) */}
        <div className="relative flex items-center">
          <Globe
            className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${isGlass ? 'text-sidebar-muted' : 'text-secondary'
              }`}
          />
          <select
            aria-label={t('Language')}
            title={t('Language')}
            value={language}
            onChange={(e) => setLanguage(e.target.value as AppLanguage)}
            className={`pl-7 pr-2 min-h-[38px] sm:min-h-[36px] py-1.5 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-accent/40 transition ${
              isGlass
                ? 'bg-sidebar-hover text-sidebar-text border border-sidebar-border hover:bg-sidebar-border/80 [&>option]:bg-sidebar-surface [&>option]:text-white'
                : 'bg-subtle text-ink border border-line hover:bg-elevated hover:border-line-strong'
            }`}
          >
            {APP_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Theme & Voice Popover */}
        <div className="relative">
          <button
            ref={themeBtnRef}
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            className={controlBtnClass}
            title={t('Theme')}
            aria-label={t('Theme')}
            aria-haspopup="dialog"
            aria-expanded={themeMenuOpen}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span
              className="w-2.5 h-2.5 rounded-full border border-obsidian/30 shrink-0"
              style={{ backgroundColor: currentThemeObj.swatch }}
            />
            <span className="hidden xl:inline">{t(currentThemeObj.label)}</span>
          </button>

          {themeMenuOpen &&
            themePos &&
            createPortal(
              <div
                ref={themePopoverRef}
                role="dialog"
                aria-label={t('Theme')}
                style={{
                  position: 'fixed',
                  top: themePos.openUp ? undefined : themePos.top,
                  bottom: themePos.openUp ? window.innerHeight - themePos.top : undefined,
                  left: themePos.left,
                  width: themePos.width,
                  maxHeight: themePos.maxHeight,
                }}
                className="bg-surface border border-line rounded-2xl shadow-xl p-3 z-[70] space-y-3 text-ink overflow-y-auto"
              >
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {t('Theme')}
                  </p>

                  {[
                    { key: 'light', title: t('Light'), icon: Sun, items: lightThemes },
                    { key: 'dark', title: t('Dark'), icon: Moon, items: darkThemes },
                  ].map((group) => {
                    const GroupIcon = group.icon;
                    return (
                      <div key={group.key} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted px-0.5">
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
                                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium border transition ${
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

                <div className="pt-2 border-t border-line">
                  <label
                    htmlFor={voiceSelectId}
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5"
                  >
                    <Mic className="w-3 h-3" />
                    <span>{t('Voice language')}</span>
                  </label>
                  <select
                    id={voiceSelectId}
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value as VoiceLanguage)}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-medium bg-elevated border border-line text-ink focus:outline-none focus:border-accent-border focus:ring-2 focus:ring-accent/40"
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

        {/* Change Password Trigger (Authenticated only) */}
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

      {/* Password Update Modal */}
      {!publicOnly && (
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
                variant="outline"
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
      )}
    </>
  );
};

export default PreferenceControls;
