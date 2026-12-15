import React, { type InputHTMLAttributes, forwardRef, useId, useRef, useState } from 'react';
import { Eye, EyeOff, Mic, MicOff } from 'lucide-react';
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
  maskable?: boolean;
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
  'tel',
  'url',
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
      maskable = false,
      className = '',
      id,
      type = 'text',
      placeholder,
      disabled,
      readOnly,
      required,
      style,
      autoComplete,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();
    const autoId = useId();
    const fieldId = id ?? autoId;
    const localRef = useRef<HTMLInputElement | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const showVisibilityToggle = (isPassword || maskable) && !rightIcon && !disabled;
    const isMaskedWithCss = maskable && !isPassword && !showPassword;
    const resolvedType = isPassword && showPassword ? 'text' : type;
    const showVoice = enableVoice && !disabled && !readOnly && !maskable && !NON_VOICE_INPUT_TYPES.has(type);
    const toggleVisibilityText = isPassword
      ? showPassword
        ? 'Hide password'
        : 'Show password'
      : showPassword
        ? 'Hide value'
        : 'Show value';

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
      <div className={`w-full min-w-0 flex flex-col ${compact ? 'gap-1' : 'gap-1.5'}`}>
        {label && (
          <label
            htmlFor={fieldId}
            className={`${compact ? 'text-[11px]' : 'text-xs'} font-semibold text-secondary uppercase tracking-wider`}
          >
            <span>{t(label)}</span>
            {required && (
              <span className="text-rose-600 font-bold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div
          className={`flex items-center gap-2 border rounded-xl px-3 bg-input-bg transition focus-within:ring-2 ${disabled
              ? 'bg-subtle border-line text-muted'
              : error
                ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-500/20'
                : 'border-input-border hover:border-line-strong focus-within:border-accent-border focus-within:ring-accent/40'
            }`}
        >
          {leftIcon}
          <input
            ref={assignRef}
            id={fieldId}
            type={resolvedType}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            autoComplete={maskable ? 'off' : autoComplete}
            style={
              isMaskedWithCss
                ? ({ ...style, WebkitTextSecurity: 'disc' } as React.CSSProperties)
                : style
            }
            placeholder={placeholder ? t(placeholder) : undefined}
            className={`w-full min-w-0 ${compact ? 'py-2 text-xs sm:text-sm' : 'py-2.5 text-sm'} text-ink placeholder:text-muted bg-transparent outline-none disabled:text-muted ${className}`}
            {...props}
          />
          {showVisibilityToggle && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              title={t(toggleVisibilityText)}
              aria-label={t(toggleVisibilityText)}
              className="min-w-[30px] min-h-[30px] inline-flex items-center justify-center p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle transition shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
          {showVoice && isSupported && (
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? t('Listening... Speak now') : t('Voice input')}
              aria-label={t('Voice input')}
              className={`min-w-[28px] min-h-[28px] inline-flex items-center justify-center p-1.5 rounded-lg transition shrink-0 ${isListening
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 animate-pulse ring-1 ring-rose-300 dark:ring-rose-500/40'
                  : 'text-muted hover:text-accent-text hover:bg-accent-soft'
                }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          )}
          {rightIcon}
        </div>
        {error && <span className="text-xs text-rose-600 dark:text-rose-400">{t(error)}</span>}
        {!error && hint && <span className="text-xs text-secondary">{t(hint)}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
