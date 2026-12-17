import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { useTranslation } from '@/hooks/useTranslation';
import { isDarkTheme, usePreferencesStore } from '@/store';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  loadingLabel?: string;
  closeOnBackdropClick?: boolean;
}

const sizeClasses: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  isLoading = false,
  loadingLabel = 'Processing...',
  closeOnBackdropClick = true,
}) => {
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnBackdropClick && !isLoading) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose, closeOnBackdropClick, isLoading]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (closeOnBackdropClick && !isLoading && e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-sidebar/50 backdrop-blur-[3px]"
    >
      <div
        className={`w-full ${sizeClasses[size]} bg-surface text-ink rounded-t-xl sm:rounded-xl shadow-xl border border-line flex flex-col max-h-[92dvh] sm:max-h-[88dvh] overflow-hidden`}
      >
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-line bg-table-subtle flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 flex-1">
            <h3 id={titleId} className="text-lg font-semibold text-heading break-words leading-snug">
              {t(title)}
            </h3>
            {subtitle && <p className="text-xs text-secondary mt-0.5 break-words">{t(subtitle)}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center -mr-1 rounded-lg text-secondary hover:text-heading hover:bg-subtle transition-colors shrink-0 disabled:opacity-40"
            aria-label={t('Close modal')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative flex-1 min-h-0 flex flex-col">
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface/90 p-4">
              <CarLoader dark={isDark} accentColor="rgb(var(--trams-accent))" speed={1.15} label={t(loadingLabel)} />
            </div>
          )}
          <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-w-0">{children}</div>
        </div>

        {footer && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-line bg-table-subtle sm:rounded-b-xl flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message: string;
  confirmLabel?: string;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Delete',
  message,
  confirmLabel = 'Delete',
  isLoading = false,
}) => {
  const { t } = useTranslation();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      isLoading={isLoading}
      loadingLabel="Deleting record..."
      closeOnBackdropClick={!isLoading}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} isLoading={isLoading} className="w-full sm:w-auto">
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-secondary leading-relaxed break-words">{t(message)}</p>
    </Modal>
  );
};
