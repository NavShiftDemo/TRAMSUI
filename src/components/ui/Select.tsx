import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Mic, MicOff, Plus, Search, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useVoiceInput } from '@/hooks/useVoiceInput';

export type OptionTone = 'dark' | 'blue' | 'amber' | 'green' | 'red';

export interface SelectOption {
  value: string | number;
  label: string;
  count?: number;
  tone?: OptionTone;
}

const OPTION_TONE_DOT_CLASSES: Record<OptionTone, string> = {
  dark: 'bg-heading/70',
  blue: 'bg-accent',
  amber: 'bg-warning',
  green: 'bg-success',
  red: 'bg-danger',
};

export interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
  prefixLabel?: string;
  'aria-label'?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  value?: string | number;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  compact?: boolean;
  pill?: boolean;
  active?: boolean;
  className?: string;
  translateOptions?: boolean;
  onCreateOption?: (inputText: string) => Promise<string | number | null | void>;
  children?: React.ReactNode;
}

export interface MultiSelectProps {
  id?: string;
  name?: string;
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  value?: (string | number)[];
  onChange?: (values: (string | number)[]) => void;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  className?: string;
  translateOptions?: boolean;
}

interface FloatingPos {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
}

function useFloatingDropdown(
  resolvedOptions: SelectOption[],
  searchable: boolean,
  hasCreateAction: boolean,
  translateOptions = false
) {
  const { t, enqueueStrings } = useTranslation();

  useEffect(() => {
    if (translateOptions && resolvedOptions.length > 0) {
      enqueueStrings(resolvedOptions.map((o) => o.label));
    }
  }, [translateOptions, resolvedOptions, enqueueStrings]);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [pos, setPos] = useState<FloatingPos | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const {
    isSupported: isVoiceSupported,
    isListening: isVoiceListening,
    toggleListening: toggleVoiceSearch,
  } = useVoiceInput({
    onResult: (transcript) => {
      setSearch(transcript);
      setHighlightIdx(0);
    },
  });

  const translatedOptions = useMemo(
    () =>
      resolvedOptions.map((o) => ({
        ...o,
        translatedLabel: translateOptions ? t(o.label) : o.label,
      })),
    [resolvedOptions, t, translateOptions]
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return translatedOptions;
    return translatedOptions.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.translatedLabel.toLowerCase().includes(q)
    );
  }, [translatedOptions, search]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const estimatedHeight = 290;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const maxWidth = window.innerWidth - 16;
    const width = Math.min(Math.max(rect.width, 220), maxWidth);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const maxHeight = Math.max(140, openUp ? rect.top - 14 : window.innerHeight - rect.bottom - 14);

    setPos({
      top: openUp ? Math.max(8, rect.top - 6) : Math.min(window.innerHeight - 16, rect.bottom + 6),
      left,
      width,
      maxHeight,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    setHighlightIdx(0);

    const timer = window.setTimeout(() => {
      if (searchable || hasCreateAction) {
        searchInputRef.current?.focus();
      }
    }, 15);

    const handleReposition = () => updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
        setSearch('');
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, searchable, hasCreateAction]);

  return {
    t,
    open,
    setOpen,
    search,
    setSearch,
    highlightIdx,
    setHighlightIdx,
    pos,
    triggerRef,
    popoverRef,
    searchInputRef,
    isVoiceSupported,
    isVoiceListening,
    toggleVoiceSearch,
    translatedOptions,
    filteredOptions,
  };
}

function extractOptionsFromChildren(children: React.ReactNode): SelectOption[] {
  const result: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child)) return;
    if (child.type === 'option') {
      const val = child.props.value ?? '';
      if (val !== '') {
        result.push({
          value: val,
          label: String(child.props.children ?? val),
        });
      }
    }
  });
  return result;
}

export const Select: React.FC<SelectProps> = ({
  id,
  name,
  label,
  prefixLabel,
  'aria-label': ariaLabel,
  error,
  options,
  placeholder = 'Select an option...',
  value = '',
  onChange,
  disabled = false,
  required = false,
  searchable = true,
  clearable = !required,
  compact = false,
  pill = false,
  active = false,
  className = '',
  translateOptions = false,
  onCreateOption,
  children,
}) => {
  const { t } = useTranslation();
  const autoId = useId();
  const fieldId = id ?? autoId;

  const resolvedOptions = useMemo(() => {
    if (options && options.length > 0) return options;
    if (children) return extractOptionsFromChildren(children);
    return options || [];
  }, [options, children]);

  const {
    open,
    setOpen,
    search,
    setSearch,
    highlightIdx,
    setHighlightIdx,
    pos,
    triggerRef,
    popoverRef,
    searchInputRef,
    isVoiceSupported,
    isVoiceListening,
    toggleVoiceSearch,
    translatedOptions,
    filteredOptions,
  } = useFloatingDropdown(resolvedOptions, searchable, Boolean(onCreateOption), translateOptions);

  const [creating, setCreating] = useState(false);

  const selectedValueStr = value === undefined || value === null ? '' : String(value);
  const selectedOption = useMemo(
    () => translatedOptions.find((o) => String(o.value) === selectedValueStr),
    [translatedOptions, selectedValueStr]
  );

  const trimmedSearch = search.trim();
  const hasExactMatch = useMemo(
    () =>
      translatedOptions.some(
        (o) =>
          o.label.trim().toLowerCase() === trimmedSearch.toLowerCase() ||
          o.translatedLabel.trim().toLowerCase() === trimmedSearch.toLowerCase()
      ),
    [translatedOptions, trimmedSearch]
  );
  const canCreate = Boolean(onCreateOption && trimmedSearch.length > 0 && !hasExactMatch);

  const emitChange = (nextVal: string | number) => {
    onChange?.({ target: { value: String(nextVal), name } });
  };

  const handleSelect = (opt: SelectOption) => {
    emitChange(opt.value);
    setOpen(false);
    setSearch('');
  };

  const handleCreate = async () => {
    if (!onCreateOption || !trimmedSearch || creating) return;
    setOpen(false);
    setCreating(true);
    try {
      const newVal = await onCreateOption(trimmedSearch);
      if (newVal !== undefined && newVal !== null && String(newVal) !== '') {
        emitChange(newVal);
      }
      setSearch('');
    } finally {
      setCreating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!disabled) setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setSearch('');
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const maxIdx = filteredOptions.length - 1 + (canCreate ? 1 : 0);
      setHighlightIdx((i) => (maxIdx < 0 ? 0 : Math.min(maxIdx, i + 1)));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (canCreate && (filteredOptions.length === 0 || highlightIdx === filteredOptions.length)) {
        void handleCreate();
        return;
      }
      const chosen = filteredOptions[highlightIdx];
      if (chosen) {
        handleSelect(chosen);
      }
    }
  };

  return (
    <div className="w-full min-w-0 flex flex-col gap-1.5 relative">
      {label && (
        <label htmlFor={fieldId} className="text-[13px] font-medium text-ink leading-snug">
          <span>{t(label)}</span>
          {required && (
            <span className="text-danger-text font-semibold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {/* Hidden native input participates cleanly in HTML5 form required validation */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={selectedValueStr}
          onChange={() => undefined}
          className="sr-only"
        />
      )}

      <button
        ref={triggerRef}
        id={fieldId}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        aria-label={ariaLabel || (label ? t(label) : t(placeholder))}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 text-left border outline-none transition ${
          pill
            ? compact
              ? 'h-9 rounded-full px-3 text-xs'
              : 'rounded-full px-3.5 py-1.5 text-[13px]'
            : `rounded-lg ${compact ? 'px-3 py-1.5 sm:py-2 text-xs sm:text-sm' : 'px-3 py-2 text-sm'}`
        } ${disabled
            ? 'bg-canvas text-disabled cursor-not-allowed border-line'
            : error
              ? 'bg-input-bg border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
              : open
                ? `${active ? 'bg-accent-soft text-accent-text' : compact && pill ? 'bg-surface' : 'bg-input-bg'} border-accent ring-2 ring-accent/20`
                : active
                  ? 'border-accent bg-accent-soft text-accent-text'
                  : `${compact && pill ? 'bg-surface text-heading hover:bg-elevated' : 'bg-input-bg hover:border-line-strong'} border-input-border focus:border-accent focus:ring-2 focus:ring-accent/20`
          } ${className}`}
      >
        <span
          className={`min-w-0 flex-1 inline-flex items-center gap-1.5 ${
            selectedOption
              ? active
                ? 'text-accent-text font-semibold'
                : 'text-ink font-medium'
              : 'text-muted'
          }`}
        >
          {selectedOption?.tone && (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${OPTION_TONE_DOT_CLASSES[selectedOption.tone]}`}
              aria-hidden="true"
            />
          )}
          {prefixLabel && (
            <span className={`shrink-0 ${active ? 'text-accent-text/80 font-medium' : 'text-secondary font-normal'}`}>
              {t(prefixLabel)}:
            </span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.translatedLabel : t(placeholder)}
          </span>
          {selectedOption?.count !== undefined && (
            <span className={`text-[11px] tabular-nums shrink-0 ${active ? 'text-accent-text/85' : 'text-secondary'}`}>
              ({selectedOption.count})
            </span>
          )}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                emitChange('');
              }}
              className="p-0.5 rounded-md text-muted hover:text-ink hover:bg-subtle"
              title={t('Clear selection')}
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-muted transition-transform duration-150 ${open ? 'rotate-180 text-accent-text' : ''
              }`}
          />
        </span>
      </button>

      {error && <span className="text-xs text-danger-text">{t(error)}</span>}

      {open &&
        pos &&
        createPortal(
          <div
            ref={popoverRef}
            onKeyDown={handleKeyDown}
            style={{
              position: 'fixed',
              top: pos.openUp ? undefined : pos.top,
              bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
            }}
            className="z-[70] bg-surface border border-line rounded-xl shadow-lg overflow-hidden flex flex-col"
          >
            {(searchable || onCreateOption) && (
              <div className="p-2 border-b border-line bg-elevated">
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setHighlightIdx(0);
                    }}
                    placeholder={
                      t(onCreateOption ? 'Type to search or add new...' : 'Type to filter...')
                    }
                    className={`w-full pl-8 ${isVoiceSupported ? 'pr-14' : 'pr-7'} py-1.5 text-xs sm:text-sm bg-input-bg border border-input-border rounded-lg text-ink placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none`}
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {isVoiceSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceSearch}
                        title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                        aria-label={t('Voice input')}
                        className={`p-0.5 rounded transition ${isVoiceListening
                            ? 'bg-danger/15 text-danger-text animate-pulse'
                            : 'text-secondary hover:text-accent-text'
                          }`}
                      >
                        {isVoiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="text-muted hover:text-ink"
                        title={t('Clear')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <ul role="listbox" className="flex-1 min-h-0 max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {filteredOptions.length === 0 && !canCreate && (
                <li className="px-3 py-4 text-center text-xs text-muted">
                  {t('No matching options')}
                </li>
              )}

              {filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === selectedValueStr;
                const isHighlighted = idx === highlightIdx;
                return (
                  <li key={`${opt.value}-${idx}`} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt)}
                      onMouseEnter={() => setHighlightIdx(idx)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors ${isSelected
                          ? 'bg-accent-soft text-accent-text font-semibold'
                          : isHighlighted
                            ? 'bg-subtle text-ink'
                            : 'text-ink hover:bg-elevated'
                        }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        {opt.tone && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${OPTION_TONE_DOT_CLASSES[opt.tone]}`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="whitespace-normal break-words leading-snug text-left">{opt.translatedLabel}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {opt.count !== undefined && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                              isSelected
                                ? 'bg-accent/15 text-accent-text font-semibold'
                                : 'bg-subtle text-secondary border border-line'
                            }`}
                          >
                            {opt.count}
                          </span>
                        )}
                        {isSelected && <Check className="w-4 h-4 text-accent-text shrink-0" />}
                      </span>
                    </button>
                  </li>
                );
              })}

              {canCreate && (
                <li className={filteredOptions.length > 0 ? 'pt-1 mt-1 border-t border-line' : ''}>
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleCreate()}
                    onMouseEnter={() => setHighlightIdx(filteredOptions.length)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold text-left transition-colors ${highlightIdx === filteredOptions.length || filteredOptions.length === 0
                        ? 'bg-accent text-accent-ink'
                        : 'bg-accent-soft text-accent-text hover:bg-accent/20'
                      }`}
                  >
                    {creating ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {creating ? `${t('Adding')} "${trimmedSearch}"...` : `${t('Add')} "${trimmedSearch}"`}
                    </span>
                  </button>
                </li>
              )}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
};

export const MultiSelect: React.FC<MultiSelectProps> = ({
  id,
  name,
  label,
  error,
  options,
  placeholder = 'Select options...',
  value = [],
  onChange,
  disabled = false,
  required = false,
  searchable = true,
  clearable = true,
  className = '',
  translateOptions = false,
}) => {
  const autoId = useId();
  const fieldId = id ?? autoId;

  const {
    t,
    open,
    setOpen,
    search,
    setSearch,
    highlightIdx,
    setHighlightIdx,
    pos,
    triggerRef,
    popoverRef,
    searchInputRef,
    isVoiceSupported,
    isVoiceListening,
    toggleVoiceSearch,
    translatedOptions,
    filteredOptions,
  } = useFloatingDropdown(options, searchable, false, translateOptions);

  const selectedKeySet = useMemo(
    () => new Set((value || []).map((v) => String(v))),
    [value]
  );

  const selectedOptions = useMemo(
    () => translatedOptions.filter((o) => selectedKeySet.has(String(o.value))),
    [translatedOptions, selectedKeySet]
  );

  const toggleValue = (optVal: string | number) => {
    const key = String(optVal);
    if (selectedKeySet.has(key)) {
      onChange?.((value || []).filter((v) => String(v) !== key));
    } else {
      onChange?.([...(value || []), optVal]);
    }
  };

  const handleSelectAllFiltered = () => {
    const existing = new Map<string, string | number>();
    (value || []).forEach((v) => existing.set(String(v), v));
    filteredOptions.forEach((opt) => existing.set(String(opt.value), opt.value));
    onChange?.(Array.from(existing.values()));
  };

  const handleClearAll = () => {
    onChange?.([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!disabled) setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setSearch('');
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const maxIdx = filteredOptions.length - 1;
      setHighlightIdx((i) => (maxIdx < 0 ? 0 : Math.min(maxIdx, i + 1)));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredOptions[highlightIdx];
      if (chosen) {
        toggleValue(chosen.value);
      }
    }
  };

  return (
    <div className="w-full min-w-0 flex flex-col gap-1.5 relative">
      {label && (
        <label htmlFor={fieldId} className="text-[13px] font-medium text-ink leading-snug">
          <span>{t(label)}</span>
          {required && (
            <span className="text-danger-text font-semibold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={selectedOptions.length > 0 ? 'selected' : ''}
          onChange={() => undefined}
          className="sr-only"
        />
      )}

      <button
        ref={triggerRef}
        id={fieldId}
        name={name}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full min-h-[40px] flex items-center justify-between gap-2 text-left bg-input-bg border rounded-lg px-3 py-1.5 text-sm outline-none transition ${
          disabled
            ? 'bg-canvas text-disabled cursor-not-allowed border-line'
            : error
              ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
              : open
                ? 'border-accent ring-2 ring-accent/20'
                : 'border-input-border hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20'
        } ${className}`}
      >
        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
          {selectedOptions.length === 0 ? (
            <span className="truncate text-muted">{t(placeholder)}</span>
          ) : (
            selectedOptions.map((opt) => (
              <span
                key={String(opt.value)}
                className="inline-flex items-center gap-1 max-w-full px-2 py-0.5 rounded-md bg-accent-soft border border-accent-border text-accent-text text-xs font-medium"
              >
                <span className="truncate">{opt.translatedLabel}</span>
                {!disabled && (
                  <span
                    role="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleValue(opt.value);
                    }}
                    className="p-0.5 rounded hover:bg-accent/20 text-accent-text"
                    title={t('Remove')}
                  >
                    <X className="w-3 h-3" />
                  </span>
                )}
              </span>
            ))
          )}
        </div>

        <span className="flex items-center gap-1 shrink-0">
          {clearable && selectedOptions.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                handleClearAll();
              }}
              className="p-0.5 rounded-md text-muted hover:text-ink hover:bg-subtle"
              title={t('Clear selection')}
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-muted transition-transform duration-150 ${
              open ? 'rotate-180 text-accent-text' : ''
            }`}
          />
        </span>
      </button>

      {error && <span className="text-xs text-danger-text">{t(error)}</span>}

      {open &&
        pos &&
        createPortal(
          <div
            ref={popoverRef}
            onKeyDown={handleKeyDown}
            style={{
              position: 'fixed',
              top: pos.openUp ? undefined : pos.top,
              bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
            }}
            className="z-[70] bg-surface border border-line rounded-xl shadow-lg overflow-hidden flex flex-col"
          >
            {searchable && (
              <div className="p-2 border-b border-line bg-elevated">
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setHighlightIdx(0);
                    }}
                    placeholder={t('Type to filter...')}
                    className={`w-full pl-8 ${isVoiceSupported ? 'pr-14' : 'pr-7'} py-1.5 text-xs sm:text-sm bg-input-bg border border-input-border rounded-lg text-ink placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none`}
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {isVoiceSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceSearch}
                        title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                        aria-label={t('Voice input')}
                        className={`p-0.5 rounded transition ${
                          isVoiceListening
                            ? 'bg-danger/15 text-danger-text animate-pulse'
                            : 'text-secondary hover:text-accent-text'
                        }`}
                      >
                        {isVoiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="text-muted hover:text-ink"
                        title={t('Clear')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {filteredOptions.length > 0 && (
              <div className="px-3 py-1.5 border-b border-line bg-subtle/50 flex items-center justify-between text-[11px]">
                <span className="text-secondary font-medium">
                  {selectedOptions.length} {t('selected')}
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="font-semibold text-accent-text hover:underline"
                  >
                    {t('Select All')}
                  </button>
                  {selectedOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="font-semibold text-danger-text hover:underline"
                    >
                      {t('Clear')}
                    </button>
                  )}
                </div>
              </div>
            )}

            <ul role="listbox" aria-multiselectable="true" className="flex-1 min-h-0 max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-4 text-center text-xs text-muted">
                  {t('No matching options')}
                </li>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = selectedKeySet.has(String(opt.value));
                  const isHighlighted = idx === highlightIdx;
                  return (
                    <li key={`${opt.value}-${idx}`}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => toggleValue(opt.value)}
                        onMouseEnter={() => setHighlightIdx(idx)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors ${
                          isSelected
                            ? 'bg-accent-soft text-accent-text font-semibold'
                            : isHighlighted
                              ? 'bg-subtle text-ink'
                              : 'text-ink hover:bg-elevated'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-accent border-accent text-accent-ink'
                                : 'border-line-strong bg-surface'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span className="whitespace-normal break-words leading-snug text-left">{opt.translatedLabel}</span>
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
};
