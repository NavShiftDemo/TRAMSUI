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
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 mb-6 border-b border-slate-200/80">
      <div className="min-w-0">
        {badge && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-2">
            {t(badge)}
          </span>
        )}
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{t(title)}</h1>
        {description && <p className="text-sm text-slate-500 mt-1">{t(description)}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
};
