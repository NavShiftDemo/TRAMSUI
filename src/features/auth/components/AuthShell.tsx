import React from 'react';
import { APP_FULL_NAME, APP_NAME } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { AuthSplitLayout } from './AuthShowcase';

interface AuthShellProps {
  children: React.ReactNode;
  badgeText?: string;
  headlineTop?: string;
  headlineBottom?: string;
  headlineAccent?: string;
  subtext?: string;
  cardMaxWidth?: 'max-w-md' | 'max-w-2xl';
}

export const AuthShell: React.FC<AuthShellProps> = ({
  children,
  headlineTop = 'Vehicle Operations & Accounts,',
  headlineBottom = '',
  headlineAccent = 'Unified.',
  subtext = '',
  cardMaxWidth = 'max-w-md',
}) => {
  const { t, language, setLanguage } = useTranslation();
  const combinedHeadline = [headlineTop, headlineBottom].filter(Boolean).join(' ');

  return (
    <AuthSplitLayout
      brand={APP_NAME}
      brandSubtitle={APP_FULL_NAME}
      headline={combinedHeadline}
      headlineAccent={headlineAccent}
      heroDescription={subtext}
      cardWidth={cardMaxWidth === 'max-w-2xl' ? 'wide' : 'compact'}
      language={language}
      onLanguageChange={setLanguage}
      t={t}
    >
      {children}
    </AuthSplitLayout>
  );
};
