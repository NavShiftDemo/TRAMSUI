import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export interface DatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string;
  onChange?: (isoDate: string) => void;
  minDate?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  compact?: boolean;
  pill?: boolean;
  className?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(iso?: string): { y: number; m: number; d: number } | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  if (m < 0 || m > 11 || d < 1 || d > 31) return null;
  return { y, m, d };
}

function toIso(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function formatReadableDate(iso: string | undefined, translate: (s: string) => string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${String(parsed.d).padStart(2, '0')} ${translate(SHORT_MONTHS[parsed.m])} ${parsed.y}`;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  name,
  label,
  value = '',
  onChange,
  minDate,
  placeholder = 'Select date',
  error,
  required = false,
  disabled = false,
  clearable = !required,
  compact = false,
  pill = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const autoId = useId();
  const fieldId = id ?? autoId;
  const today = useMemo(() => new Date(), []);
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const selectedParsed = useMemo(() => parseIsoDate(value), [value]);
  const minParsed = useMemo(() => parseIsoDate(minDate), [minDate]);
  const minIso = minParsed ? toIso(minParsed.y, minParsed.m, minParsed.d) : null;

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedParsed?.y ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedParsed?.m ?? today.getMonth());
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number; openUp: boolean } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedParsed) {
      setViewYear(selectedParsed.y);
      setViewMonth(selectedParsed.m);
    }
  }, [selectedParsed]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(308, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 330 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, openUp ? rect.top - 14 : window.innerHeight - rect.bottom - 14);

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

    const handleReposition = () => updatePosition();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
  }, [viewYear, viewMonth]);

  const canGoPrevMonth = !minParsed || viewYear > minParsed.y || (viewYear === minParsed.y && viewMonth > minParsed.m);

  const prevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const yearOptions = useMemo(() => {
    const current = today.getFullYear();
    const minYear = minParsed ? minParsed.y : current - 40;
    const list: number[] = [];
    for (let y = minYear; y <= current + 15; y++) list.push(y);
    return list;
  }, [today, minParsed]);

  const displayValue = formatReadableDate(value, t);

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
          name={name}
          value={value}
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
        className={`w-full flex items-center justify-between gap-2 text-left bg-input-bg border ${
          pill ? 'rounded-full px-3.5 py-1.5 text-[13px]' : `rounded-lg ${compact ? 'px-3 py-1.5 sm:py-2 text-xs sm:text-sm' : 'px-3 py-2 text-sm'}`
        } outline-none transition ${disabled
            ? 'bg-canvas text-disabled cursor-not-allowed border-line'
            : error
              ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
              : open
                ? 'border-accent ring-2 ring-accent/20'
                : 'border-input-border hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20'
          } ${className}`}
      >
        <span className={`truncate tabular-nums ${displayValue ? 'text-ink font-medium' : 'text-muted'}`}>
          {displayValue || t(placeholder)}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              className="p-0.5 rounded-md text-muted hover:text-ink hover:bg-subtle"
              title={t('Clear date')}
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <CalendarIcon className={`w-4 h-4 ${open ? 'text-accent-text' : 'text-muted'}`} />
        </span>
      </button>

      {error && <span className="text-xs text-danger-text">{t(error)}</span>}

      {open &&
        pos &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: pos.openUp ? undefined : pos.top,
              bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
            }}
            className="z-[70] bg-surface border border-line rounded-xl shadow-lg p-3.5 select-none overflow-y-auto"
          >
            {/* Header Navigation */}
            <div className="flex items-center justify-between gap-1.5 pb-3 border-b border-line">
              <button
                type="button"
                disabled={!canGoPrevMonth}
                onClick={prevMonth}
                className="p-1.5 rounded-lg text-secondary hover:bg-subtle hover:text-ink disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0"
                aria-label={t('Previous month')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label={t('Month')}
                  className="min-w-0 flex-1 max-w-[130px] px-2 py-1 text-xs font-semibold text-ink bg-elevated border border-line rounded-lg focus:outline-none focus:border-accent-border"
                >
                  {MONTH_NAMES.map((mName, idx) => {
                    if (minParsed && viewYear === minParsed.y && idx < minParsed.m) return null;
                    return (
                      <option key={mName} value={idx}>
                        {t(mName)}
                      </option>
                    );
                  })}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => {
                    const nextY = Number(e.target.value);
                    setViewYear(nextY);
                    if (minParsed && nextY === minParsed.y && viewMonth < minParsed.m) {
                      setViewMonth(minParsed.m);
                    }
                  }}
                  aria-label={t('Year')}
                  className="shrink-0 px-2 py-1 text-xs font-semibold text-ink bg-elevated border border-line rounded-lg tabular-nums focus:outline-none focus:border-accent-border"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-lg text-secondary hover:bg-subtle hover:text-ink transition-colors shrink-0"
                aria-label={t('Next month')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 pt-2.5 pb-1 text-center">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-[11px] font-semibold text-muted uppercase">
                  {t(wd)}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 tabular-nums">
              {calendarDays.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="h-9 sm:h-8" />;
                }
                const cellIso = toIso(viewYear, viewMonth, day);
                if (minIso && cellIso < minIso) {
                  return <div key={cellIso} className="h-9 sm:h-8" aria-hidden="true" />;
                }
                const isSelected = cellIso === value;
                const isToday = cellIso === todayIso;

                return (
                  <button
                    key={cellIso}
                    type="button"
                    onClick={() => {
                      onChange?.(cellIso);
                      setOpen(false);
                    }}
                    className={`h-9 sm:h-8 w-full rounded-lg text-xs font-medium transition-colors flex items-center justify-center ${isSelected
                        ? 'bg-accent text-accent-ink font-semibold shadow-sm'
                        : isToday
                          ? 'bg-accent-soft text-accent-text font-semibold ring-1 ring-accent-border'
                          : 'text-ink hover:bg-subtle'
                      }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Footer Shortcuts */}
            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-line text-xs">
              {(!minIso || todayIso >= minIso) ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(todayIso);
                    setOpen(false);
                  }}
                  className="font-semibold text-accent-text hover:bg-accent-soft px-2 py-1 rounded-lg transition-colors"
                >
                  {t('Today')}
                </button>
              ) : (
                <span />
              )}
              {clearable && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setOpen(false);
                  }}
                  className="font-medium text-secondary hover:text-ink px-2 py-1 rounded-lg hover:bg-subtle transition-colors"
                >
                  {t('Clear')}
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
