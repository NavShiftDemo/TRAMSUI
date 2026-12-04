import React from 'react';
import { AuthShell } from './components/AuthShell';
import { LoginForm } from './components/LoginForm';

export const LoginPage: React.FC = () => {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
};

export default LoginPage;
