import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import { Building2, Globe, KeyRound, Mic, Palette, ShieldCheck } from 'lucide-react';
import { APP_LANGUAGES, APP_THEMES } from '@/i18n/translations';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { tenantsService } from '@/services/modules.service';
import { usePreferencesStore, useToastStore } from '@/store';
import { AppLanguage, TenantDto, VoiceLanguage } from '@/types';
import { extractErrorMessage } from '@/utils';
import { Button, Input, Modal } from '../ui';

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
  const toastError = useToastStore((s) => s.error);

  const canSwitchTenant = !publicOnly && isActiveSystemDeveloper();
  const [tenants, setTenants] = useState<TenantDto[]>([]);

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeRef = useRef<HTMLDivElement>(null);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  useEffect(() => {
    if (!canSwitchTenant) return;
    let active = true;
    tenantsService
      .getAll({ pageNumber: 1, pageSize: 100 })
      .then((res) => {
        if (active) setTenants(res.items || []);
      })
      .catch(() => {
        // Keep silent if tenant catalog fails temporarily
      });
    return () => {
      active = false;
    };
  }, [canSwitchTenant]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [themeMenuOpen]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toastError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toastError('New password and confirmation password do not match.');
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
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to update password.'));
    } finally {
      setPwdSubmitting(false);
    }
  };

  const isGlass = variant === 'glass';
  const controlBtnClass = isGlass
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/10 text-white border border-white/15 hover:bg-white/20 transition whitespace-nowrap'
    : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100/90 text-slate-700 border border-slate-200/80 hover:bg-slate-200/70 transition whitespace-nowrap';

  const currentThemeObj = APP_THEMES.find((item) => item.id === theme) || APP_THEMES[0];

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Tenant Switcher (Strictly Active System Developer only) */}
        {canSwitchTenant && (
          <div className="relative flex items-center">
            <Building2 className="w-3.5 h-3.5 text-indigo-600 absolute left-2.5 pointer-events-none" />
            <select
              aria-label={t('Switch Tenant')}
              title={t('Switch Tenant')}
              value={activeTenantId === null ? '' : String(activeTenantId)}
              onChange={(e) => {
                const raw = e.target.value;
                setActiveTenantId(raw === '' ? null : Number(raw));
              }}
              className="pl-7 pr-2 py-1.5 rounded-xl text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/90 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 max-w-[175px] sm:max-w-[220px] truncate"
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
            className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${
              isGlass ? 'text-slate-200' : 'text-slate-500'
            }`}
          />
          <select
            aria-label={t('Language')}
            title={t('Language')}
            value={language}
            onChange={(e) => setLanguage(e.target.value as AppLanguage)}
            className={`pl-7 pr-2 py-1.5 rounded-xl text-xs font-medium focus:outline-none transition ${
              isGlass
                ? 'bg-white/10 text-white border border-white/15 hover:bg-white/20 [&>option]:text-slate-900'
                : 'bg-slate-100/90 text-slate-700 border border-slate-200/80 hover:bg-slate-200/70'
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
        <div className="relative" ref={themeRef}>
          <button
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            className={controlBtnClass}
            title={t('Theme')}
            aria-label={t('Theme')}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
              style={{ backgroundColor: currentThemeObj.swatch }}
            />
            <span className="hidden xl:inline">{t(currentThemeObj.label)}</span>
          </button>

          {themeMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50 space-y-3 text-slate-800">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  {t('Theme')}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {APP_THEMES.map((item) => {
                    const selected = item.id === theme;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTheme(item.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium border transition ${
                          selected
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                            : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="flex -space-x-1">
                            <span
                              className="w-3.5 h-3.5 rounded-full ring-2 ring-white"
                              style={{ backgroundColor: item.sidebarSwatch }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full ring-2 ring-white"
                              style={{ backgroundColor: item.swatch }}
                            />
                          </span>
                          <span>{t(item.label)}</span>
                        </span>
                        {selected && <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  <Mic className="w-3 h-3" />
                  <span>{t('Voice language')}</span>
                </label>
                <select
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value as VoiceLanguage)}
                  className="w-full px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="auto">{t('Auto (App Language)')}</option>
                  <option value="en-IN">English (India)</option>
                  <option value="ta-IN">தமிழ் (Tamil)</option>
                  <option value="hi-IN">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>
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
          onClose={() => setPwdOpen(false)}
          title={t('Change Password')}
          size="sm"
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => setPwdOpen(false)}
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
            onSubmit={(e) => void handlePasswordSubmit(e)}
            className="space-y-4"
          >
            <Input
              label="Current Password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm New Password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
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
