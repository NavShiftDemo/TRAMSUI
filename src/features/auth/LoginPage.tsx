import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth.service';
import { getLandingRouteForUser } from '@/hooks/usePermissions';
import { useAuthStore, useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';
import { TramsBrandLogin } from './components/TramsBrandLogin';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const REMEMBERED_LOGIN_KEY = 'trams_remembered_login_id';

function readRememberedIdentifier(): string {
  try {
    return localStorage.getItem(REMEMBERED_LOGIN_KEY) || '';
  } catch {
    return '';
  }
}

function saveRememberedIdentifier(identifier: string, remember: boolean): void {
  try {
    if (remember && identifier) {
      localStorage.setItem(REMEMBERED_LOGIN_KEY, identifier);
    } else {
      localStorage.removeItem(REMEMBERED_LOGIN_KEY);
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const toastSuccess = useToastStore((s) => s.success);
  const [error, setError] = useState('');

  const initialIdentifier = useMemo(() => readRememberedIdentifier(), []);

  const handleLogin = async ({
    identifier,
    password,
    rememberMe,
  }: {
    identifier: string;
    password: string;
    rememberMe: boolean;
  }) => {
    setError('');

    const trimmed = identifier.trim();
    if (!trimmed) {
      setError('Enter your email address or mobile number.');
      return;
    }

    const digitsOnly = trimmed.replace(/\D/g, '');
    const looksLikeMobile = /^\+?\d[\d\s-]{8,}$/.test(trimmed) && INDIAN_MOBILE_REGEX.test(digitsOnly.slice(-10));
    const isValidEmail = EMAIL_REGEX.test(trimmed);

    if (!isValidEmail && !looksLikeMobile) {
      setError('Enter a valid email address or 10-digit mobile number.');
      return;
    }

    if (!password) {
      setError('Enter your password.');
      return;
    }

    try {
      const payloadIdentifier = isValidEmail ? trimmed : digitsOnly.slice(-10);
      const res = await authService.login({ email: payloadIdentifier, password });
      if (!res.success || !res.data?.token) {
        setError(res.message || 'Invalid credentials.');
        return;
      }

      saveRememberedIdentifier(payloadIdentifier, rememberMe);

      const { token, ...userProfile } = res.data;
      setSession(token, userProfile);
      toastSuccess(`${t('Welcome back')}, ${userProfile.name}!`);

      navigate(getLandingRouteForUser(userProfile), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <TramsBrandLogin
      initialIdentifier={initialIdentifier}
      initialRememberMe={Boolean(initialIdentifier)}
      error={error}
      onSubmit={handleLogin}
      forgotPasswordHref={ROUTES.FORGOT_PASSWORD}
      registerHref={ROUTES.REGISTER}
    />
  );
};

export default LoginPage;
