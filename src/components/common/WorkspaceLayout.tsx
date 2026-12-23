import React from 'react';
import { AlertTriangle, ArrowLeft, GitMerge } from 'lucide-react';
import { Badge, type BadgeColor } from '../ui';
import { useTranslation } from '@/hooks/useTranslation';

interface WorkspaceFrameProps {
  title?: string;
  subtitle?: React.ReactNode;
  onBack?: () => void;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Framed white enterprise workspace card matching INDEXER's primary container layout. */
export const WorkspaceFrame: React.FC<WorkspaceFrameProps> = ({
  title,
  subtitle,
  onBack,
  actions,
  tabs,
  children,
  className = '',
}) => {
  const { t } = useTranslation();

  return (
    <section
      className={`bg-surface border border-line rounded-xl shadow-card p-4 sm:p-6 space-y-5 min-w-0 ${className}`}
    >
      {(title || onBack || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="w-8 h-8 rounded-full border border-ink/50 text-heading hover:bg-subtle inline-flex items-center justify-center shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                title={t('Back')}
                aria-label={t('Back')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              {title && <h1 className="trams-page-title break-words">{t(title)}</h1>}
              {subtitle && (
                <p className="text-xs text-secondary mt-0.5 break-words">
                  {typeof subtitle === 'string' ? t(subtitle) : subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}

      {tabs && <div className="-mt-1">{tabs}</div>}

      <div className="space-y-5 min-w-0">{children}</div>
    </section>
  );
};

interface InfoCalloutPairProps {
  importantTitle?: string;
  importantItems: string[];
  procedureTitle?: string;
  procedureSteps: string[];
}

/** Two-column amber/blue top-bordered note and workflow strips matching INDEXER Screen 2. */
export const InfoCalloutPair: React.FC<InfoCalloutPairProps> = ({
  importantTitle = 'Important note',
  importantItems,
  procedureTitle = 'Working procedure',
  procedureSteps,
}) => {
  const { t } = useTranslation();

  if (importantItems.length === 0 && procedureSteps.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {importantItems.length > 0 && (
        <div className="bg-surface border border-line border-t-2 border-t-warning rounded-xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
            <h4 className="text-sm font-semibold text-heading">{t(importantTitle)}</h4>
          </div>
          <ul className="space-y-1.5 text-[13px] text-secondary list-disc pl-5">
            {importantItems.map((item, idx) => (
              <li key={idx} className="leading-relaxed break-words">
                {t(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {procedureSteps.length > 0 && (
        <div className="bg-surface border border-line border-t-2 border-t-accent rounded-xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <GitMerge className="w-4 h-4 text-accent-text shrink-0" />
            <h4 className="text-sm font-semibold text-heading">{t(procedureTitle)}</h4>
          </div>
          <ol className="space-y-2 text-[13px] text-secondary">
            {procedureSteps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-accent-soft text-accent-text border border-accent-border text-[11px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <span className="break-words">{t(step)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};

export interface DetailFieldItem {
  label: string;
  value: React.ReactNode;
}

export interface DetailSectionBlock {
  title: string;
  icon?: React.ReactNode;
  fields: DetailFieldItem[];
  note?: string;
}

export interface DetailProfileLayoutProps {
  initials: string;
  avatarUrl?: string | null;
  title: string;
  subtitle?: string;
  statusText?: string;
  statusColor?: BadgeColor;
  metaChips?: { label: string; icon?: React.ReactNode }[];
  action?: React.ReactNode;
  sections: DetailSectionBlock[];
}

/** Structured top-accented hero banner + 2-column detail cards matching INDEXER Screen 4. */
export const DetailProfileLayout: React.FC<DetailProfileLayoutProps> = ({
  initials,
  avatarUrl,
  title,
  subtitle,
  statusText,
  statusColor = 'green',
  metaChips = [],
  action,
  sections,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line border-t-2 border-t-orange rounded-xl p-4 sm:p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={title}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-line shrink-0 shadow-sm bg-elevated"
            />
          ) : (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-orange text-white font-bold text-lg sm:text-xl inline-flex items-center justify-center shrink-0 shadow-sm">
              {initials}
            </div>
          )}
          <div className="min-w-0 space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold text-heading truncate">{title}</h2>
            {subtitle && <p className="text-xs sm:text-[13px] text-secondary break-words">{subtitle}</p>}
            {(statusText || metaChips.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {statusText && <Badge color={statusColor}>{statusText}</Badge>}
                {metaChips.map((chip, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-elevated border border-line text-xs font-medium text-ink"
                  >
                    {chip.icon}
                    <span>{chip.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {action && <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
      </div>

      {sections.length > 0 && (
        <div className={`grid grid-cols-1 ${sections.length > 1 ? 'lg:grid-cols-2' : ''} gap-4`}>
          {sections.map((section, idx) => (
            <div
              key={idx}
              className="bg-surface border border-line rounded-xl overflow-hidden shadow-card flex flex-col"
            >
              <div className="px-4 py-3 bg-table-subtle border-b border-line flex items-center gap-2">
                {section.icon && <span className="text-orange shrink-0">{section.icon}</span>}
                <h3 className="text-sm font-semibold text-heading">{t(section.title)}</h3>
              </div>
              <div className="p-4 sm:p-5 space-y-4 flex-1">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
                  {section.fields.map((field, fIdx) => (
                    <div key={fIdx} className="min-w-0">
                      <dt className="text-xs font-medium text-secondary break-words">{t(field.label)}</dt>
                      <dd className="text-[13px] font-semibold text-heading mt-0.5 break-words tabular-nums">
                        {field.value || '-'}
                      </dd>
                    </div>
                  ))}
                </dl>

                {section.note && (
                  <div className="bg-elevated border border-line border-l-[3px] border-l-orange rounded-r-lg p-3 space-y-0.5">
                    <p className="text-xs font-semibold text-secondary">{t('Note')}</p>
                    <p className="text-[13px] text-heading break-words">{t(section.note)}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
