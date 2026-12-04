import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, subtitle, action }) => {
  const { t } = useTranslation();
  return (
    <div
      className={`bg-white border border-slate-200/90 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden ${className}`}
    >
      {(title || action) && (
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/40">
          <div className="min-w-0 flex-1">
            {title && <h3 className="text-sm font-semibold text-slate-900 tracking-tight truncate">{t(title)}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5 break-words">{t(subtitle)}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  subtext?: string;
  accent?: 'slate' | 'blue' | 'indigo' | 'emerald' | 'amber' | 'rose';
}

const accentBg: Record<NonNullable<StatCardProps['accent']>, string> = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  blue: 'bg-sky-50 text-sky-600 ring-sky-200/70',
  indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-200/70',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
  amber: 'bg-amber-50 text-amber-600 ring-amber-200/70',
  rose: 'bg-rose-50 text-rose-600 ring-rose-200/70',
};

const accentTopBar: Record<NonNullable<StatCardProps['accent']>, string> = {
  slate: 'bg-slate-400',
  blue: 'bg-sky-500',
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtext,
  accent = 'slate',
}) => {
  const { t } = useTranslation();
  return (
    <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300/90 hover:shadow-sm transition-all flex items-start justify-between gap-4">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${accentTopBar[accent]}`} />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{t(label)}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight tabular-nums truncate">
          {typeof value === 'string' ? t(value) : value}
        </p>
        {subtext && <p className="text-xs text-slate-500 mt-1.5 truncate">{t(subtext)}</p>}
      </div>
      {icon && (
        <div className={`p-2.5 rounded-xl shrink-0 ring-1 ring-inset ${accentBg[accent]}`}>{icon}</div>
      )}
    </div>
  );
};
