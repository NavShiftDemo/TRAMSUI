import React from 'react';
import { Loader2, Inbox } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export const Spinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
      <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
      <span>{t(label)}</span>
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
      <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        <Inbox className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-slate-800">{t(title)}</p>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">{t(description)}</p>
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
    error: 'bg-rose-50 border-rose-200 text-rose-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-sky-50 border-sky-200 text-sky-700',
  }[type];

  return <div className={`border rounded-xl px-4 py-3 text-xs font-medium ${palette}`}>{t(message)}</div>;
};
