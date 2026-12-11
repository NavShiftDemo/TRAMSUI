import React from 'react';
import { FileClock, Trash2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '../ui';

interface DraftNoticeBannerProps {
  visible: boolean;
  onDiscard: () => void;
  disabled?: boolean;
}

/** Shows an inline banner inside a create modal when an unsaved draft was restored from browser cache. */
export const DraftNoticeBanner: React.FC<DraftNoticeBannerProps> = ({
  visible,
  onDiscard,
  disabled = false,
}) => {
  const { t } = useTranslation();

  if (!visible) return null;

  return (
    <div className="bg-amber-50/90 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <FileClock className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
          {t('Saved draft restored from browser cache.')}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onDiscard}
        disabled={disabled}
        className="border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/20"
      >
        <Trash2 className="w-3.5 h-3.5" />
        {t('Discard draft')}
      </Button>
    </div>
  );
};
