import { type TextareaHTMLAttributes, forwardRef, useRef } from 'react';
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
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={id}
              className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1 ${
                required ? 'text-indigo-950' : 'text-slate-700'
              }`}
            >
              <span>{t(label)}</span>
              {required && (
                <span className="text-rose-600 font-bold text-sm leading-none" title={t('Required')} aria-hidden="true">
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
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium transition ${
                  isListening
                    ? 'bg-rose-100 text-rose-600 animate-pulse'
                    : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50'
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
            id={id}
            rows={rows}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            placeholder={placeholder ? t(placeholder) : undefined}
            className={`w-full px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border rounded-xl outline-none transition focus:ring-2 ${
              !label && showVoice && isSupported ? 'pr-9' : ''
            } ${
              error
                ? 'border-rose-400 border-l-[3px] border-l-rose-500 focus:border-rose-500 focus:ring-rose-500/15'
                : required
                  ? 'border-slate-300 border-l-[3px] border-l-indigo-600 focus:border-indigo-500 focus:ring-indigo-500/15'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
            } ${className}`}
            {...props}
          />
          {!label && showVoice && isSupported && (
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? t('Listening... Speak now') : t('Voice input')}
              aria-label={t('Voice input')}
              className={`absolute right-2.5 top-2.5 p-1 rounded-lg transition ${
                isListening
                  ? 'bg-rose-100 text-rose-600 animate-pulse'
                  : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
        {error && <span className="text-xs text-rose-600">{t(error)}</span>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
