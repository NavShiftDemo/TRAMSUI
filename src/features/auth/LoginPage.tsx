import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SmokeLogin } from '@/components/ui/smoke-login';
import { APP_FULL_NAME, APP_NAME, ROUTES } from '@/constants';
import { authService } from '@/services/auth.service';
import { useAuthStore, useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const toastSuccess = useToastStore((s) => s.success);
  const [error, setError] = useState('');

  const handleLogin = async ({ email, password }: { email: string; password: string }) => {
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    try {
      const res = await authService.login({ email: trimmedEmail, password });
      if (!res.success || !res.data?.token) {
        setError(res.message || 'Invalid credentials.');
        return;
      }

      const { token, ...userProfile } = res.data;
      setSession(token, userProfile);
      toastSuccess(`Welcome back, ${userProfile.name}!`);

      const roles = userProfile.roles || [];
      const isDriverOnly =
        roles.length > 0 && roles.every((r) => r.toLowerCase() === 'driver');
      navigate(isDriverOnly ? ROUTES.DRIVER_PORTAL : ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <SmokeLogin
      brand={APP_NAME}
      brandSubtitle={APP_FULL_NAME}
      headline="Operate every asset. Scale with "
      headlineAccent="precision."
      heroDescription="Manage your fleet, machinery, drivers, maintenance and financial operations from one unified platform."
      title="Welcome back"
      subtitle="Sign in with your organization credentials to manage assets and dispatch."
      error={error}
      onSubmit={handleLogin}
      forgotPasswordHref={ROUTES.FORGOT_PASSWORD}
      signUpHref={ROUTES.REGISTER}
      defaultTheme="dark"
      footer={<span>Secured with JWT Bearer Auth &amp; Role-Based Access Control</span>}
    />
  );
};

export default LoginPage;
