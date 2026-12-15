import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, subtitle, action }) => {
  const { t } = useTranslation();

  return (
    <div
      className={`bg-surface border border-line rounded-2xl shadow-card overflow-hidden ${className}`}
    >
      {(title || action) && (
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-elevated">
          <div className="min-w-0 flex-1">
            {title && <h3 className="text-sm font-semibold text-ink tracking-tight break-words">{t(title)}</h3>}
            {subtitle && (
              <p className="text-xs text-secondary mt-0.5 break-words">
                {typeof subtitle === 'string' ? t(subtitle) : subtitle}
              </p>
            )}
          </div>
          {action && <div className="w-full sm:w-auto max-w-full flex flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
};

export type StatCardAccent = 'lime' | 'emerald' | 'info' | 'warning' | 'danger' | 'charcoal' | 'slate';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  subtext?: React.ReactNode;
  accent?: StatCardAccent;
  badgeText?: string;
}

const cardSurfaceStyles: Record<StatCardAccent, string> = {
  lime: 'bg-accent-soft/65 border-accent-border dark:bg-accent-soft/55 dark:border-accent-border',
  emerald: 'bg-[#EFFBF5] border-[#C5EEDB] dark:bg-[#16221C] dark:border-[#1F4A35]',
  info: 'bg-[#EEF8FD] border-[#C1E4F4] dark:bg-[#152026] dark:border-[#1E465B]',
  warning: 'bg-[#FEF7EC] border-[#F6DFB5] dark:bg-[#231E15] dark:border-[#533D18]',
  danger: 'bg-[#FDF1F1] border-[#F5C6C6] dark:bg-[#241717] dark:border-[#592626]',
  charcoal: 'bg-surface border-line',
  slate: 'bg-surface border-line',
};

const iconBoxStyles: Record<StatCardAccent, string> = {
  lime: 'bg-accent text-accent-ink ring-accent-border/60',
  emerald: 'bg-[#16A36A] text-white ring-[#16A36A]/30',
  info: 'bg-[#159BD0] text-white ring-[#159BD0]/30',
  warning: 'bg-[#E69A24] text-[#141711] ring-[#E69A24]/30',
  danger: 'bg-[#DC5252] text-white ring-[#DC5252]/30',
  charcoal: 'bg-sidebar text-accent ring-sidebar-border',
  slate: 'bg-elevated text-ink ring-line',
};

const topBarStyles: Record<StatCardAccent, string> = {
  lime: 'bg-accent',
  emerald: 'bg-[#16A36A]',
  info: 'bg-[#159BD0]',
  warning: 'bg-[#E69A24]',
  danger: 'bg-[#DC5252]',
  charcoal: 'bg-sidebar dark:bg-accent',
  slate: 'bg-line-strong',
};

const pillStyles: Record<StatCardAccent, string> = {
  lime: 'bg-accent-soft text-accent-text border-accent-border',
  emerald: 'bg-[#D8F5E7] text-[#0E6A44] border-[#A7E4C7] dark:bg-[#16A36A]/20 dark:text-[#4ADE9B] dark:border-[#16A36A]/35',
  info: 'bg-[#D9EFF9] text-[#0E6B90] border-[#A6DAF0] dark:bg-[#159BD0]/20 dark:text-[#57C3EC] dark:border-[#159BD0]/35',
  warning: 'bg-[#FCEAD0] text-[#8E5908] border-[#F0CD8E] dark:bg-[#E69A24]/20 dark:text-[#FBBF5C] dark:border-[#E69A24]/35',
  danger: 'bg-[#FADADA] text-[#9E2E2E] border-[#EFA8A8] dark:bg-[#DC5252]/20 dark:text-[#FCA5A5] dark:border-[#DC5252]/35',
  charcoal: 'bg-accent-soft text-accent-text border-accent-border',
  slate: 'bg-elevated text-secondary border-line',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtext,
  accent = 'lime',
  badgeText,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={`relative h-full overflow-hidden border rounded-2xl p-4 sm:p-5 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between gap-3.5 ${cardSurfaceStyles[accent]}`}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${topBarStyles[accent]}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-secondary uppercase tracking-wider leading-snug break-words">
            {t(label)}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-ink mt-1.5 tracking-tight tabular-nums break-words leading-snug">
            {typeof value === 'string' ? t(value) : value}
          </p>
        </div>
        {icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-inset shadow-sm ${iconBoxStyles[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
      {(subtext || badgeText) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-line/70">
          {subtext ? (
            <p className="text-xs text-secondary leading-snug break-words min-w-0">
              {typeof subtext === 'string' ? t(subtext) : subtext}
            </p>
          ) : (
            <span />
          )}
          {badgeText && (
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 tabular-nums ${pillStyles[accent]}`}
            >
              {t(badgeText)}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
