import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  FileText,
  GitMerge,
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { createPortal } from 'react-dom';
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

export interface DetailMediaItem {
  label: string;
  url?: string | null;
}

export interface DetailChildTable {
  title: string;
  columns: { key: string; header: string; align?: 'left' | 'right' }[];
  rows: Record<string, React.ReactNode>[];
  loading?: boolean;
  emptyText?: string;
}

export interface DetailSectionBlock {
  title: string;
  icon?: React.ReactNode;
  fields: DetailFieldItem[];
  note?: string;
}

export function isLikelyPdfUrl(url: string): boolean {
  return /\.pdf($|\?)/i.test(url) || /\/raw\/upload\//i.test(url);
}

interface LightboxMediaItem {
  label: string;
  url: string;
}

const ImageLightboxPortal: React.FC<{
  items: LightboxMediaItem[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
}> = ({ items, activeIndex, onSelectIndex, onClose }) => {
  const { t } = useTranslation();
  const isOpen = activeIndex >= 0 && activeIndex < items.length;
  const active = isOpen ? items[activeIndex] : null;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!active || typeof document === 'undefined') return null;

  const isPdf = isLikelyPdfUrl(active.url);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[70] bg-sidebar/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-4xl w-full bg-surface border border-line rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="px-4 py-3 border-b border-line bg-table-subtle flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-heading truncate">
            {t(active.label)}
            {items.length > 1 ? ` (${activeIndex + 1}/${items.length})` : ''}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={active.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-elevated"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t('Open')}
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg bg-cancel-bg text-white text-xs font-semibold hover:opacity-90"
            >
              {t('Close')}
            </button>
          </div>
        </div>
        <div className="p-4 bg-canvas flex flex-col items-center justify-center overflow-auto max-h-[calc(90vh-56px)] gap-3">
          {isPdf ? (
            <div className="py-10 flex flex-col items-center gap-3 text-center">
              <FileText className="w-12 h-12 text-accent-text" />
              <p className="text-sm font-medium text-heading">{t(active.label)}</p>
              <a
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t('Open Document')}
              </a>
            </div>
          ) : (
            <img
              src={active.url}
              alt={t(active.label)}
              className="max-w-full max-h-[68vh] object-contain rounded-lg"
            />
          )}

          {items.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-line w-full">
              {items.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={`${item.label}-${idx}`}
                    type="button"
                    onClick={() => onSelectIndex(idx)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-accent text-accent-ink border-accent font-semibold'
                        : 'bg-surface text-secondary border-line hover:text-heading hover:bg-elevated'
                    }`}
                  >
                    {t(item.label)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

/** Compact inline thumbnail shown inside table rows only when image/document URLs exist. */
export const TableImageThumb: React.FC<{
  images: DetailMediaItem[];
  size?: 'sm' | 'md';
}> = ({ images, size = 'md' }) => {
  const { t } = useTranslation();
  const [brokenMap, setBrokenMap] = useState<Record<string, boolean>>({});
  const [previewIdx, setPreviewIdx] = useState(-1);

  const valid = images
    .map((item) => ({
      label: item.label,
      url: item.url?.trim() || '',
    }))
    .filter((item) => Boolean(item.url));

  if (valid.length === 0) return null;

  const firstRenderableIdx = valid.findIndex(
    (item) => !isLikelyPdfUrl(item.url) && !brokenMap[item.url]
  );
  const primaryIdx = firstRenderableIdx >= 0 ? firstRenderableIdx : 0;
  const primary = valid[primaryIdx];
  const isPdf = isLikelyPdfUrl(primary.url);
  const isBroken = Boolean(brokenMap[primary.url]);
  const sizeClass = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg';

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPreviewIdx(primaryIdx);
        }}
        title={`${t(primary.label)}${valid.length > 1 ? ` (+${valid.length - 1})` : ''}`}
        aria-label={t(primary.label)}
        className={`relative ${sizeClass} border border-line bg-surface overflow-hidden inline-flex items-center justify-center shrink-0 hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors`}
      >
        {isPdf || isBroken ? (
          <FileText className="w-4 h-4 text-accent-text" />
        ) : (
          <img
            src={primary.url}
            alt={t(primary.label)}
            onError={() => setBrokenMap((prev) => ({ ...prev, [primary.url]: true }))}
            className="w-full h-full object-cover"
          />
        )}
        {valid.length > 1 && (
          <span className="absolute right-0 bottom-0 px-1 rounded-tl bg-sidebar/85 text-white text-[9px] font-bold leading-tight tabular-nums">
            +{valid.length - 1}
          </span>
        )}
      </button>
      <ImageLightboxPortal
        items={valid}
        activeIndex={previewIdx}
        onSelectIndex={setPreviewIdx}
        onClose={() => setPreviewIdx(-1)}
      />
    </>
  );
};

/** Responsive image/document gallery rendered inside detail modals when uploads exist. */
export const DetailImageGallery: React.FC<{
  images?: DetailMediaItem[];
  title?: string;
}> = ({ images = [], title = 'Uploaded Images & Documents' }) => {
  const { t } = useTranslation();
  const [brokenMap, setBrokenMap] = useState<Record<string, boolean>>({});
  const [previewIdx, setPreviewIdx] = useState(-1);

  const validImages = images
    .map((item) => ({
      label: item.label,
      url: item.url?.trim() || '',
    }))
    .filter((item) => Boolean(item.url));

  if (validImages.length === 0) return null;

  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-card">
      <div className="px-4 py-3 bg-table-subtle border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-orange shrink-0" />
          <h3 className="text-sm font-semibold text-heading">{t(title)}</h3>
        </div>
        <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[11px] font-semibold text-secondary tabular-nums">
          {validImages.length}
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {validImages.map((img, idx) => {
          const isPdf = isLikelyPdfUrl(img.url);
          const isBroken = Boolean(brokenMap[img.url]);
          return (
            <div
              key={`${img.label}-${idx}`}
              className="group border border-line rounded-xl overflow-hidden bg-elevated flex flex-col"
            >
              {!isPdf && !isBroken ? (
                <button
                  type="button"
                  onClick={() => setPreviewIdx(idx)}
                  className="relative w-full h-36 bg-surface overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <img
                    src={img.url}
                    alt={t(img.label)}
                    onError={() => setBrokenMap((prev) => ({ ...prev, [img.url]: true }))}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sidebar/80 text-white text-[11px] font-medium opacity-90 group-hover:opacity-100">
                    <ZoomIn className="w-3 h-3" />
                    {t('View')}
                  </span>
                </button>
              ) : (
                <a
                  href={img.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-36 flex flex-col items-center justify-center gap-1.5 bg-surface text-secondary hover:text-heading px-3 text-center"
                >
                  <FileText className="w-7 h-7 text-accent-text" />
                  <span className="text-xs font-medium">{t('Open Document')}</span>
                </a>
              )}

              <div className="px-3 py-2 border-t border-line flex items-center justify-between gap-2 bg-surface">
                <span className="text-xs font-semibold text-heading truncate">
                  {t(img.label)}
                </span>
                <a
                  href={img.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-text hover:underline shrink-0"
                  title={t('Open in new tab')}
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{t('Open')}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <ImageLightboxPortal
        items={validImages}
        activeIndex={previewIdx}
        onSelectIndex={setPreviewIdx}
        onClose={() => setPreviewIdx(-1)}
      />
    </div>
  );
};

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
