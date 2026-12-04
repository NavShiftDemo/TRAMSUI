import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export interface DatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string;
  onChange?: (isoDate: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  compact?: boolean;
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

function formatReadableDate(iso?: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${String(parsed.d).padStart(2, '0')} ${SHORT_MONTHS[parsed.m]} ${parsed.y}`;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  name,
  label,
  value = '',
  onChange,
  placeholder = 'Select date',
  error,
  required = false,
  disabled = false,
  clearable = !required,
  compact = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const today = useMemo(() => new Date(), []);
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const selectedParsed = useMemo(() => parseIsoDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedParsed?.y ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedParsed?.m ?? today.getMonth());
  const [pos, setPos] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null);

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

  const prevMonth = () => {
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
    const list: number[] = [];
    for (let y = current - 40; y <= current + 15; y++) list.push(y);
    return list;
  }, [today]);

  const displayValue = formatReadableDate(value);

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
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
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
        <span className={`truncate tabular-nums ${displayValue ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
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
              className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title="Clear date"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <CalendarIcon className={`w-4 h-4 ${open ? 'text-indigo-600' : 'text-slate-400'}`} />
        </span>
      </button>

      {error && <span className="text-xs text-rose-600">{t(error)}</span>}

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
            }}
            className="z-[70] bg-white border border-slate-200/95 rounded-2xl shadow-xl ring-1 ring-slate-900/5 p-3.5 select-none"
          >
            {/* Header Navigation */}
            <div className="flex items-center justify-between gap-1.5 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="Month"
                  className="px-2 py-1 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  {MONTH_NAMES.map((mName, idx) => (
                    <option key={mName} value={idx}>
                      {t(mName)}
                    </option>
                  ))}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="Year"
                  className="px-2 py-1 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-indigo-500"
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
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 pt-2.5 pb-1 text-center">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-[11px] font-semibold text-slate-400 uppercase">
                  {wd}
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
                    className={`h-9 sm:h-8 w-full rounded-lg text-xs font-medium transition-colors flex items-center justify-center ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                        : isToday
                          ? 'bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-300'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Footer Shortcuts */}
            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => {
                  onChange?.(todayIso);
                  setOpen(false);
                }}
                className="font-semibold text-indigo-600 hover:text-indigo-700 px-2 py-1 rounded-lg hover:bg-indigo-50"
              >
                {t('Today')}
              </button>
              {clearable && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setOpen(false);
                  }}
                  className="font-medium text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100"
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
