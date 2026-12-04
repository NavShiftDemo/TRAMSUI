import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useToastStore, type ToastType } from '@/store/toastStore';

const styles: Record<ToastType, { wrap: string; icon: React.ReactNode }> = {
  success: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
  },
  error: {
    wrap: 'bg-rose-50 border-rose-200 text-rose-900',
    icon: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />,
  },
  warning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />,
  },
  info: {
    wrap: 'bg-sky-50 border-sky-200 text-sky-900',
    icon: <Info className="w-5 h-5 text-sky-600 shrink-0" />,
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
              <p className="text-xs leading-relaxed break-words">{t(item.message)}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="opacity-60 hover:opacity-100 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
