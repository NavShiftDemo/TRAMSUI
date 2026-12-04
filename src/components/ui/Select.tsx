import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Mic, MicOff, Plus, Search, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useVoiceInput } from '@/hooks/useVoiceInput';

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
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
  className?: string;
  onCreateOption?: (inputText: string) => Promise<string | number | null | void>;
  children?: React.ReactNode;
}

interface FloatingPos {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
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
  className = '',
  onCreateOption,
  children,
}) => {
  const { t, enqueueStrings } = useTranslation();

  const resolvedOptions = useMemo(() => {
    if (options && options.length > 0) return options;
    if (children) return extractOptionsFromChildren(children);
    return options || [];
  }, [options, children]);

  useEffect(() => {
    if (resolvedOptions.length > 0) {
      enqueueStrings(resolvedOptions.map((o) => o.label));
    }
  }, [resolvedOptions, enqueueStrings]);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [creating, setCreating] = useState(false);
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
        translatedLabel: t(o.label),
      })),
    [resolvedOptions, t]
  );

  const selectedValueStr = value === undefined || value === null ? '' : String(value);
  const selectedOption = useMemo(
    () => translatedOptions.find((o) => String(o.value) === selectedValueStr),
    [translatedOptions, selectedValueStr]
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

    setPos({
      top: openUp ? Math.max(8, rect.top - 6) : Math.min(window.innerHeight - 16, rect.bottom + 6),
      left,
      width,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    setHighlightIdx(0);

    const timer = window.setTimeout(() => {
      if (searchable || onCreateOption) {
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
  }, [open, searchable, onCreateOption]);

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
    setCreating(true);
    try {
      const newVal = await onCreateOption(trimmedSearch);
      if (newVal !== undefined && newVal !== null && String(newVal) !== '') {
        emitChange(newVal);
      }
      setOpen(false);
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
    <div className="w-full flex flex-col gap-1.5 relative">
      {label && (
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
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 text-left bg-white border rounded-xl outline-none transition ${
          compact ? 'px-3 py-1.5 sm:py-2 text-xs sm:text-sm' : 'px-3 py-2.5 text-sm'
        } ${
          disabled
            ? 'bg-slate-50 text-slate-500 cursor-not-allowed border-slate-200'
            : error
              ? 'border-rose-400 border-l-[3px] border-l-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
              : open
                ? required
                  ? 'border-indigo-500 border-l-[3px] border-l-indigo-600 ring-2 ring-indigo-500/15'
                  : 'border-indigo-500 ring-2 ring-indigo-500/15'
                : required
                  ? 'border-slate-300 border-l-[3px] border-l-indigo-600 hover:border-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15'
                  : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15'
        } ${className}`}
      >
        <span className={`truncate ${selectedOption ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
          {selectedOption ? selectedOption.translatedLabel : t(placeholder)}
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
              className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
              open ? 'rotate-180 text-indigo-600' : ''
            }`}
          />
        </span>
      </button>

      {error && <span className="text-xs text-rose-600">{error}</span>}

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
            }}
            className="z-[70] bg-white border border-slate-200/95 rounded-2xl shadow-xl ring-1 ring-slate-900/5 overflow-hidden"
          >
            {(searchable || onCreateOption) && (
              <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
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
                    className={`w-full pl-8 ${isVoiceSupported ? 'pr-14' : 'pr-7'} py-1.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none`}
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
                            ? 'bg-rose-100 text-rose-600 animate-pulse'
                            : 'text-slate-400 hover:text-indigo-600'
                        }`}
                      >
                        {isVoiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="text-slate-400 hover:text-slate-600"
                        title={t('Clear')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <ul role="listbox" className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {filteredOptions.length === 0 && !canCreate && (
                <li className="px-3 py-4 text-center text-xs text-slate-400">
                  {t('No matching options')}
                </li>
              )}

              {filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === selectedValueStr;
                const isHighlighted = idx === highlightIdx;
                return (
                  <li key={`${opt.value}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt)}
                      onMouseEnter={() => setHighlightIdx(idx)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm text-left transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700 font-semibold'
                          : isHighlighted
                            ? 'bg-slate-100 text-slate-900'
                            : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{opt.translatedLabel}</span>
                      {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                    </button>
                  </li>
                );
              })}

              {canCreate && (
                <li className={filteredOptions.length > 0 ? 'pt-1 mt-1 border-t border-slate-100' : ''}>
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleCreate()}
                    onMouseEnter={() => setHighlightIdx(filteredOptions.length)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-left transition-colors ${
                      highlightIdx === filteredOptions.length || filteredOptions.length === 0
                        ? 'bg-indigo-600 text-white'
                        : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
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
