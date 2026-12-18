import React from 'react';
import { CheckCircle2, Copy, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useToastStore } from '@/store';

interface GeneratedCodeBannerProps {
  title: string;
  code: string;
  copyLabel: string;
  copiedToastPrefix?: string;
  details?: React.ReactNode;
  onDismiss: () => void;
}

export const GeneratedCodeBanner: React.FC<GeneratedCodeBannerProps> = ({
  title,
  code,
  copyLabel,
  copiedToastPrefix,
  details,
  onDismiss,
}) => {
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toastSuccess(`${t(copiedToastPrefix || copyLabel)} ${code}`);
    } catch {
      toastError(t('Could not copy to clipboard.'));
    }
  };

  return (
    <div className="trams-sidebar-shell bg-sidebar text-sidebar-text border border-sidebar-border rounded-xl px-4 py-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-sidebar-active-icon text-obsidian inline-flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-sidebar-text">
              {t(title)}
            </p>
            <span className="inline-flex items-center max-w-full break-all px-2.5 py-0.5 rounded-md bg-sidebar-active border border-sidebar-accent/40 font-mono text-xs sm:text-sm font-bold text-sidebar-active-icon select-all">
              {code}
            </span>
          </div>
          {details && (
            <p className="text-xs text-sidebar-muted break-words">
              {details}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          {t(copyLabel)}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center p-1.5 rounded-lg text-sidebar-muted hover:text-sidebar-text hover:bg-sidebar-hover transition-colors"
          aria-label={t('Dismiss notification')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
