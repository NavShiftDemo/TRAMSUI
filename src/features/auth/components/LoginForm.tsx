import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, LockKeyhole, Eye, EyeOff, ArrowRight, Shield } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { useAuthStore, useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginForm: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const toastSuccess = useToastStore((s) => s.success);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) return setError('Enter your email address.');
    if (!EMAIL_REGEX.test(email.trim())) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');

    setLoading(true);
    try {
      const res = await authService.login({ email: email.trim(), password });
      if (!res.success || !res.data?.token) {
        return setError(res.message || 'Invalid credentials.');
      }

      const { token, ...userProfile } = res.data;
      setSession(token, userProfile);
      toastSuccess(`Welcome back, ${userProfile.name}!`);

      const isDriverOnly =
        userProfile.roles.length > 0 &&
        userProfile.roles.every((r) => r.toLowerCase() === 'driver');
      navigate(isDriverOnly ? ROUTES.DRIVER_PORTAL : ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 mb-1.5">
          <Shield className="w-3.5 h-3.5" />
          <span>{t('Workspace Sign In')}</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{t('Access your fleet portal')}</h2>
        <p className="text-xs text-slate-500 mt-1">
          {t('Sign in with your organization credentials to manage assets and dispatch.')}
        </p>
      </div>

      {error && (
        <div className="mb-4">
          <Alert type="error" message={error} />
        </div>
      )}

      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <Input
          id="email"
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          placeholder="operator@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="w-4 h-4 text-slate-400 shrink-0" />}
        />

        <Input
          id="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<LockKeyhole className="w-4 h-4 text-slate-400 shrink-0" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-700 focus:outline-none p-1"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5">
          <Link to={ROUTES.FORGOT_PASSWORD} className="font-medium text-slate-600 hover:text-slate-950">
            {t('Forgot password?')}
          </Link>
          <Link to={ROUTES.REGISTER} className="font-semibold text-indigo-600 hover:text-indigo-700">
            {t('Create organization →')}
          </Link>
        </div>

        <Button type="submit" isLoading={loading} size="lg" className="w-full mt-2 shadow-sm">
          <span>Sign In to Workspace</span>
          {!loading && <ArrowRight className="w-4 h-4" />}
        </Button>
      </form>

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>{t('Role-based session enforcement')}</span>
        <span>v2.0 Enterprise</span>
      </div>
    </div>
  );
};

export default LoginForm;
