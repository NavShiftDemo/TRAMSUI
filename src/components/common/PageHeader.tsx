import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions, badge }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 mb-5 border-b border-line">
      <div className="min-w-0">
        {badge && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-soft text-accent-text border border-accent-border mb-2">
            {t(badge)}
          </span>
        )}
        <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">{t(title)}</h1>
        {description && <p className="text-sm text-secondary mt-1">{t(description)}</p>}
      </div>
      {actions && <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 max-w-full">{actions}</div>}
    </div>
  );
};
