import React, { type InputHTMLAttributes, forwardRef, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { applyVoiceTranscriptToElement, useVoiceInput } from '@/hooks/useVoiceInput';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  compact?: boolean;
  enableVoice?: boolean;
  voiceLang?: string;
}

const NON_VOICE_INPUT_TYPES = new Set([
  'password',
  'date',
  'datetime-local',
  'time',
  'month',
  'week',
  'hidden',
  'file',
  'checkbox',
  'radio',
  'color',
  'range',
]);

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      compact = false,
      enableVoice = true,
      voiceLang,
      className = '',
      id,
      type = 'text',
      placeholder,
      disabled,
      readOnly,
      required,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();
    const localRef = useRef<HTMLInputElement | null>(null);
    const showVoice = enableVoice && !disabled && !readOnly && !NON_VOICE_INPUT_TYPES.has(type);

    const { isSupported, isListening, toggleListening } = useVoiceInput({
      langOverride: voiceLang,
      onResult: (transcript) => applyVoiceTranscriptToElement(localRef.current, transcript, type),
    });

    const assignRef = (node: HTMLInputElement | null) => {
      localRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    return (
      <div className={`w-full flex flex-col ${compact ? 'gap-1' : 'gap-1.5'}`}>
        {label && (
          <label
            htmlFor={id}
            className={`${compact ? 'text-[11px]' : 'text-xs'} font-semibold uppercase tracking-wider flex items-center gap-1 ${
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
        )}
        <div
          className={`flex items-center gap-2 border rounded-xl px-3 bg-white transition focus-within:ring-2 ${
            error
              ? 'border-rose-400 border-l-[3px] border-l-rose-500 focus-within:border-rose-500 focus-within:ring-rose-500/15'
              : required
                ? 'border-slate-300 border-l-[3px] border-l-indigo-600 focus-within:border-indigo-500 focus-within:ring-indigo-500/15'
                : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-indigo-500/15'
          }`}
        >
          {leftIcon}
          <input
            ref={assignRef}
            id={id}
            type={type}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            placeholder={placeholder ? t(placeholder) : undefined}
            className={`w-full ${compact ? 'py-1.5 sm:py-2 text-xs sm:text-sm' : 'py-2.5 text-sm'} text-slate-900 placeholder:text-slate-400 bg-transparent outline-none disabled:text-slate-500 ${className}`}
            {...props}
          />
          {showVoice && isSupported && (
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? t('Listening... Speak now') : t('Voice input')}
              aria-label={t('Voice input')}
              className={`p-1 rounded-lg transition shrink-0 ${
                isListening
                  ? 'bg-rose-100 text-rose-600 animate-pulse ring-1 ring-rose-300'
                  : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          )}
          {rightIcon}
        </div>
        {error && <span className="text-xs text-rose-600">{t(error)}</span>}
        {!error && hint && <span className="text-xs text-slate-500">{t(hint)}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
