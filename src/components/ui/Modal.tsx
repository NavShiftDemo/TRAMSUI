import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CarLoader } from '@/components/CarLoader';
import { usePreferencesStore } from '@/store';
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
}) => {
  const isDark = usePreferencesStore((s) => s.theme === 'dark');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-obsidian/70 backdrop-blur-sm">
      <div
        className={`w-full ${sizeClasses[size]} bg-surface text-ink rounded-t-2xl sm:rounded-2xl shadow-2xl border border-line flex flex-col max-h-[92vh] sm:max-h-[88vh]`}
      >
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-line flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-ink truncate">{title}</h3>
            {subtitle && <p className="text-xs text-secondary mt-0.5 break-words">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-2 -mr-1 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors shrink-0 disabled:opacity-40"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative flex-1 min-h-0 flex flex-col">
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface/85 backdrop-blur-[2px] p-4">
              <CarLoader dark={isDark} accentColor="#C4F000" speed={1.15} label={loadingLabel} />
            </div>
          )}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1">{children}</div>
        </div>

        {footer && (
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-line bg-elevated sm:rounded-b-2xl flex flex-wrap items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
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
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    size="sm"
    isLoading={isLoading}
    loadingLabel="Deleting record..."
    footer={
      <>
        <Button variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} isLoading={isLoading}>
          {confirmLabel}
        </Button>
      </>
    }
  >
    <p className="text-sm text-secondary">{message}</p>
  </Modal>
);
