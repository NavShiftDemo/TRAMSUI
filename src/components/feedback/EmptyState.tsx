import React from 'react';
import { Inbox } from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { useTranslation } from '@/hooks/useTranslation';
import { isDarkTheme, usePreferencesStore } from '@/store';

export const Spinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => {
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  return (
    <div className="flex items-center justify-center py-6">
      <CarLoader dark={isDark} accentColor="rgb(var(--trams-accent))" label={t(label)} />
    </div>
  );
};

export const EmptyState: React.FC<{
  title?: string;
  description?: string;
  action?: React.ReactNode;
}> = ({
  title = 'No records found',
  description = 'There are no items matching your current criteria.',
  action,
}) => {
    const { t } = useTranslation();
    return (
      <div className="py-12 px-4 text-center flex flex-col items-center">
        <div className="w-12 h-12 rounded-2xl bg-elevated border border-line text-secondary flex items-center justify-center mb-3.5 shadow-card">
          <Inbox className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-ink">{t(title)}</p>
        <p className="text-xs text-secondary mt-1 max-w-sm leading-relaxed">{t(description)}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    );
  };

export const Alert: React.FC<{
  type?: 'error' | 'success' | 'info' | 'warning';
  message: string;
}> = ({ type = 'info', message }) => {
  const { t } = useTranslation();
  const palette = {
    error: 'bg-danger/10 border-danger/30 text-[#B43B3B] dark:text-[#FCA5A5]',
    success: 'bg-success/10 border-success/30 text-[#117A50] dark:text-[#4ADE9B]',
    warning: 'bg-warning/10 border-warning/30 text-[#9A610C] dark:text-[#FBBF5C]',
    info: 'bg-info/10 border-info/30 text-[#0F76A0] dark:text-[#57C3EC]',
  }[type];

  return <div className={`border rounded-xl px-4 py-3 text-xs font-medium ${palette}`}>{t(message)}</div>;
};
