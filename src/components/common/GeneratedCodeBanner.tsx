import React from 'react';
import { CheckCircle2, Copy, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useToastStore } from '@/store';
import { Button } from '../ui';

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
    <div className="bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
              {t(title)}
            </p>
            <span className="inline-flex items-center max-w-full break-all px-2.5 py-0.5 rounded-lg bg-surface border border-emerald-300 dark:border-emerald-500/40 font-mono text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 select-all">
              {code}
            </span>
          </div>
          {details && (
            <p className="text-xs text-emerald-800/90 dark:text-emerald-200/90 break-words">
              {details}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
        <Button
          size="sm"
          variant="outline"
          onClick={() => void handleCopy()}
          className="border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
        >
          <Copy className="w-3.5 h-3.5" />
          {t(copyLabel)}
        </Button>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
          aria-label={t('Dismiss notification')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
