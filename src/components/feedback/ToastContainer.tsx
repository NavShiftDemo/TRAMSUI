import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useToastStore, type ToastType } from '@/store/toastStore';

const styles: Record<ToastType, { wrap: string; icon: React.ReactNode }> = {
  success: {
    wrap: 'bg-surface border-success/35 text-ink',
    icon: <CheckCircle2 className="w-5 h-5 text-success shrink-0" />,
  },
  error: {
    wrap: 'bg-surface border-danger/35 text-ink',
    icon: <AlertCircle className="w-5 h-5 text-danger shrink-0" />,
  },
  warning: {
    wrap: 'bg-surface border-warning/35 text-ink',
    icon: <AlertTriangle className="w-5 h-5 text-warning shrink-0" />,
  },
  info: {
    wrap: 'bg-surface border-info/35 text-ink',
    icon: <Info className="w-5 h-5 text-info shrink-0" />,
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();
  const { t } = useTranslation();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-3 left-3 right-3 sm:left-auto sm:top-4 sm:right-4 z-[60] flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none">
      {toasts.map((item) => {
        const cfg = styles[item.type];
        return (
          <div
            key={item.id}
            className={`pointer-events-auto border rounded-xl p-3.5 shadow-lg flex items-start gap-3 transition-all ${cfg.wrap}`}
          >
            {cfg.icon}
            <div className="flex-1 min-w-0">
              {item.title && <p className="text-xs font-semibold">{t(item.title)}</p>}
              <p className="text-xs leading-relaxed text-secondary break-words">{t(item.message)}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label={t('Close')}
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-muted hover:text-ink p-1 rounded-lg hover:bg-subtle transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
