import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  stickyHeader?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  icon,
  action,
  stickyHeader = false,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={`bg-surface border border-line rounded-xl shadow-card ${
        stickyHeader ? 'overflow-x-clip' : 'overflow-hidden'
      } ${className}`}
    >
      {(title || action) && (
        <div
          style={
            stickyHeader
              ? { top: 'calc(var(--trams-header-h, 56px) + var(--trams-tabs-h, 0px))' }
              : undefined
          }
          className={`px-4 sm:px-5 py-3 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-table-subtle ${
            stickyHeader ? 'md:sticky md:z-[12] rounded-t-[11px]' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {icon && <span className="shrink-0">{icon}</span>}
            <div className="min-w-0">
              {title && (
                <h3 className="text-[15px] font-semibold text-heading leading-snug break-words">
                  {t(title)}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-secondary mt-0.5 break-words">
                  {typeof subtitle === 'string' ? t(subtitle) : subtitle}
                </p>
              )}
            </div>
          </div>
          {action && (
            <div className="w-full sm:w-auto max-w-full flex flex-wrap items-center gap-2">
              {action}
            </div>
          )}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
};

export type StatCardAccent =
  | 'blue'
  | 'lime'
  | 'emerald'
  | 'info'
  | 'orange'
  | 'warning'
  | 'danger'
  | 'charcoal'
  | 'slate';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  subtext?: React.ReactNode;
  accent?: StatCardAccent;
  badgeText?: string;
  active?: boolean;
  onClick?: () => void;
}

const iconCircleStyles: Record<StatCardAccent, string> = {
  blue: 'bg-accent/12 text-accent-text',
  lime: 'bg-accent/12 text-accent-text',
  emerald: 'bg-success/12 text-success-text',
  info: 'bg-info/12 text-info-text',
  orange: 'bg-orange/12 text-orange-text',
  warning: 'bg-warning/15 text-warning-text',
  danger: 'bg-danger/12 text-danger-text',
  charcoal: 'bg-subtle text-heading',
  slate: 'bg-subtle text-secondary',
};

const accentBarStyles: Record<StatCardAccent, string> = {
  blue: 'bg-accent',
  lime: 'bg-accent',
  emerald: 'bg-success',
  info: 'bg-info',
  orange: 'bg-orange',
  warning: 'bg-warning',
  danger: 'bg-danger',
  charcoal: 'bg-sidebar',
  slate: 'bg-line-strong',
};

const activeBorderStyles: Record<StatCardAccent, string> = {
  blue: 'border-accent ring-1 ring-accent/20',
  lime: 'border-accent ring-1 ring-accent/20',
  emerald: 'border-success ring-1 ring-success/20',
  info: 'border-info ring-1 ring-info/20',
  orange: 'border-orange ring-1 ring-orange/20',
  warning: 'border-warning ring-1 ring-warning/25',
  danger: 'border-danger ring-1 ring-danger/20',
  charcoal: 'border-line-strong ring-1 ring-line-strong/30',
  slate: 'border-line-strong ring-1 ring-line-strong/30',
};

const valueColorStyles: Record<StatCardAccent, string> = {
  blue: 'text-accent-text',
  lime: 'text-accent-text',
  emerald: 'text-success-text',
  info: 'text-info-text',
  orange: 'text-orange-text',
  warning: 'text-warning-text',
  danger: 'text-danger-text',
  charcoal: 'text-heading',
  slate: 'text-heading',
};

const pillStyles: Record<StatCardAccent, string> = {
  blue: 'bg-accent-soft text-accent-text border-accent-border',
  lime: 'bg-accent-soft text-accent-text border-accent-border',
  emerald: 'bg-success/12 text-success-text border-success/25',
  info: 'bg-info/12 text-info-text border-info/25',
  orange: 'bg-orange/12 text-orange-text border-orange/25',
  warning: 'bg-warning/15 text-warning-text border-warning/30',
  danger: 'bg-danger/12 text-danger-text border-danger/25',
  charcoal: 'bg-subtle text-heading border-line',
  slate: 'bg-elevated text-secondary border-line',
};

/** Clean left-accent-bar white KPI card with top-right icon & right-aligned footnote matching reference screenshots. */
export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtext,
  accent = 'blue',
  badgeText,
  active = false,
  onClick,
}) => {
  const { t } = useTranslation();

  const cardClass = `relative h-full w-full text-left overflow-hidden bg-surface border rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 shadow-card transition-all flex flex-col justify-between gap-2.5 ${
    active ? activeBorderStyles[accent] : 'border-line hover:border-line-strong'
  } ${onClick ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent' : ''}`;

  const content = (
    <>
      <span
        className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full ${accentBarStyles[accent]}`}
        aria-hidden="true"
      />

      <div className="flex items-center justify-between gap-2 pl-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-secondary leading-snug truncate">
          {t(label)}
        </p>
        {icon && (
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconCircleStyles[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 pl-1 min-w-0">
        <p className={`text-2xl font-bold tracking-tight tabular-nums leading-tight min-w-0 break-words ${valueColorStyles[accent]}`}>
          {typeof value === 'string' ? t(value) : value}
        </p>

        <div className="flex items-center gap-1.5 min-w-0 max-w-full">
          {subtext && (
            <span className="text-[11px] font-medium text-secondary break-words leading-snug">
              {typeof subtext === 'string' ? t(subtext) : subtext}
            </span>
          )}
          {badgeText && (
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 tabular-nums ${pillStyles[accent]}`}
            >
              {t(badgeText)}
            </span>
          )}
        </div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClass}>
        {content}
      </button>
    );
  }

  return <div className={cardClass}>{content}</div>;
};
