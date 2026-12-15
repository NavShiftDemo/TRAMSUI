import { type TextareaHTMLAttributes, forwardRef, useId, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { applyVoiceTranscriptToElement, useVoiceInput } from '@/hooks/useVoiceInput';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  enableVoice?: boolean;
  voiceLang?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      enableVoice = true,
      voiceLang,
      className = '',
      id,
      rows = 3,
      placeholder,
      disabled,
      readOnly,
      required,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();
    const autoId = useId();
    const fieldId = id ?? autoId;
    const localRef = useRef<HTMLTextAreaElement | null>(null);
    const showVoice = enableVoice && !disabled && !readOnly;

    const { isSupported, isListening, toggleListening } = useVoiceInput({
      langOverride: voiceLang,
      onResult: (transcript) => applyVoiceTranscriptToElement(localRef.current, transcript),
    });

    const assignRef = (node: HTMLTextAreaElement | null) => {
      localRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    return (
      <div className="w-full min-w-0 flex flex-col gap-1.5">
        {label && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={fieldId} className="text-xs font-semibold text-secondary uppercase tracking-wider">
              <span>{t(label)}</span>
              {required && (
                <span className="text-rose-600 font-bold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
                  *
                </span>
              )}
            </label>
            {showVoice && isSupported && (
              <button
                type="button"
                onClick={toggleListening}
                title={isListening ? t('Listening... Speak now') : t('Voice input')}
                aria-label={t('Voice input')}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium transition ${isListening
                    ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 animate-pulse'
                    : 'text-secondary hover:text-accent-text hover:bg-accent-soft'
                  }`}
              >
                {isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                <span>{isListening ? t('Listening... Speak now') : t('Voice input')}</span>
              </button>
            )}
          </div>
        )}
        <div className="relative">
          <textarea
            ref={assignRef}
            id={fieldId}
            rows={rows}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            placeholder={placeholder ? t(placeholder) : undefined}
            className={`w-full px-3 py-2.5 text-sm text-ink placeholder:text-muted bg-input-bg border rounded-xl outline-none transition focus:ring-2 disabled:bg-subtle disabled:text-muted ${!label && showVoice && isSupported ? 'pr-9' : ''
              } ${error
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-input-border hover:border-line-strong focus:border-accent-border focus:ring-accent/40'
              } ${className}`}
            {...props}
          />
          {!label && showVoice && isSupported && (
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? t('Listening... Speak now') : t('Voice input')}
              aria-label={t('Voice input')}
              className={`absolute right-2.5 top-2.5 p-1 rounded-lg transition ${isListening
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 animate-pulse'
                  : 'text-muted hover:text-accent-text hover:bg-accent-soft'
                }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
        {error && <span className="text-xs text-rose-600 dark:text-rose-400">{t(error)}</span>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
