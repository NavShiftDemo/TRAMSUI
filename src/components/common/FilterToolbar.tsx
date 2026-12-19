import React, { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Filter,
  Mic,
  MicOff,
  Search,
  X,
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { Select, type SelectOption } from '../ui';

export interface StatusPillOption {
  key: string;
  label: string;
  count?: number;
  tone?: 'dark' | 'blue' | 'amber' | 'green' | 'red';
}

export interface CategoryChipOption {
  key: string;
  label: string;
  count?: number;
}

export interface ToolbarFilterSlot {
  key: string;
  label: string;
  node: React.ReactNode;
}

interface ModuleHeaderBarProps {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  extra?: React.ReactNode;
}

/** Clean module header row matching reference screenshots: left colored icon + bold title, right pill CTA. */
export const ModuleHeaderBar: React.FC<ModuleHeaderBarProps> = ({
  title,
  icon,
  action,
  extra,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="text-accent-text shrink-0">{icon}</span>}
        <h1 className="text-[22px] sm:text-2xl font-bold tracking-tight text-heading truncate">
          {t(title)}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {extra}
        {action}
      </div>
    </div>
  );
};

export interface FilterToolbarCardProps {
  search?: string;
  searchPlaceholder?: string;
  onSearchChange?: (val: string) => void;
  /** Segmented = connected white pill group (Drivers/Customers); badges = colored status count pills (Jobs). */
  statusPillVariant?: 'segmented' | 'badges';
  statusPills?: StatusPillOption[];
  activeStatusKey?: string;
  onStatusChange?: (key: string) => void;
  /** Row 2 category chips (Expenses style). */
  categoryChips?: CategoryChipOption[];
  activeCategoryKey?: string;
  onCategoryChange?: (key: string) => void;
  /** Inline or expandable dropdown filters (Jobs / Expenses / Vehicles). */
  filterSlots?: ToolbarFilterSlot[];
  filtersAlwaysOpen?: boolean;
  activeFilterCount?: number;
  onClearFilters?: () => void;
  /** Quick single-row right dropdown beside pills (e.g. All Villages / All Types). */
  quickSelect?: {
    placeholder: string;
    value: string;
    options: SelectOption[];
    onChange: (value: string) => void;
  };
  /** Sort dropdown inside Row 1 utility controls. */
  sortOptions?: SelectOption[];
  sortValue?: string;
  onSortChange?: (val: string) => void;
  /** Optional CSV export trigger. */
  onExport?: () => void;
  exportDisabled?: boolean;
  /** Primary pill CTA rendered cleanly at the right end of Row 1 (Users & Access format). */
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

const BADGE_PILL_STYLES: Record<
  NonNullable<StatusPillOption['tone']>,
  { active: string; idle: string }
> = {
  dark: {
    active: 'bg-sidebar text-sidebar-text border-sidebar shadow-sm',
    idle: 'bg-subtle text-heading border-line hover:bg-line/70',
  },
  blue: {
    active: 'bg-accent text-accent-ink border-accent shadow-sm',
    idle: 'bg-accent-soft text-accent-text border-accent-border hover:bg-accent/15',
  },
  amber: {
    active: 'bg-warning text-obsidian border-warning shadow-sm',
    idle: 'bg-warning/15 text-warning-text border-warning/30 hover:bg-warning/25',
  },
  green: {
    active: 'bg-success text-white border-success shadow-sm',
    idle: 'bg-success/10 text-success-text border-success/25 hover:bg-success/20',
  },
  red: {
    active: 'bg-danger text-white border-danger shadow-sm',
    idle: 'bg-danger/10 text-danger-text border-danger/25 hover:bg-danger/20',
  },
};

/** Separate rounded white search + status pill + filter dropdown toolbar card rendered above DataTables. */
export const FilterToolbarCard: React.FC<FilterToolbarCardProps> = ({
  search = '',
  searchPlaceholder = 'Search...',
  onSearchChange,
  statusPillVariant = 'segmented',
  statusPills,
  activeStatusKey,
  onStatusChange,
  categoryChips,
  activeCategoryKey,
  onCategoryChange,
  filterSlots,
  filtersAlwaysOpen = false,
  activeFilterCount = 0,
  onClearFilters,
  quickSelect,
  sortOptions,
  sortValue = '',
  onSortChange,
  onExport,
  exportDisabled = false,
  primaryAction,
  secondaryAction,
}) => {
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState(search);
  const [filtersOpen, setFiltersOpen] = useState(filtersAlwaysOpen);

  const {
    isSupported: isVoiceSupported,
    isListening: isVoiceListening,
    toggleListening: toggleVoiceSearch,
  } = useVoiceInput({
    onResult: (transcript) => setLocalSearch(transcript),
  });

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  const hasExpandableFilters = Boolean(filterSlots && filterSlots.length > 0 && !filtersAlwaysOpen);
  const showRow2Slots = Boolean(
    filterSlots && filterSlots.length > 0 && (filtersAlwaysOpen || filtersOpen)
  );
  const showRow2Categories = Boolean(categoryChips && categoryChips.length > 0);

  return (
    <div className="bg-surface border border-line rounded-2xl p-3 sm:p-4 shadow-card space-y-3">
      {/* Row 1: Pill Search | Status Pills | Sort | Filters | Export | Primary CTA */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 flex-1 min-w-0">
          {onSearchChange && (
            <div className="relative flex-1 min-w-0 lg:max-w-md">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={t(searchPlaceholder)}
                aria-label={t(searchPlaceholder)}
                className={`w-full h-10 pl-10 ${
                  isVoiceSupported ? 'pr-9' : localSearch ? 'pr-8' : 'pr-4'
                } text-sm border border-input-border rounded-full bg-input-bg text-ink placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition`}
              />
              {localSearch && !isVoiceListening && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    onSearchChange('');
                  }}
                  className={`absolute ${
                    isVoiceSupported ? 'right-8' : 'right-2.5'
                  } top-1/2 -translate-y-1/2 p-1 rounded-full text-muted hover:text-heading hover:bg-subtle`}
                  aria-label={t('Clear selection')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {isVoiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                  aria-label={t('Voice input')}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-full transition ${
                    isVoiceListening
                      ? 'bg-danger/15 text-danger-text animate-pulse'
                      : 'text-secondary hover:text-accent-text hover:bg-accent-soft'
                  }`}
                >
                  {isVoiceListening ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          )}

          {onSearchChange && statusPills && statusPills.length > 0 && onStatusChange && (
            <span className="hidden lg:block h-6 w-px bg-line shrink-0" aria-hidden="true" />
          )}

          {/* Status Pills */}
          {statusPills &&
            statusPills.length > 0 &&
            onStatusChange &&
            (statusPillVariant === 'segmented' ? (
              <div className="inline-flex flex-wrap items-center p-1 rounded-full border border-line bg-surface gap-0.5 max-w-full shrink-0">
                {statusPills.map((pill) => {
                  const active = pill.key === activeStatusKey;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => onStatusChange(pill.key)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all inline-flex items-center gap-1 whitespace-nowrap ${
                        active
                          ? 'bg-accent text-accent-ink font-semibold shadow-sm'
                          : 'text-secondary hover:text-heading'
                      }`}
                    >
                      <span>{t(pill.label)}</span>
                      {pill.count !== undefined && (
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? 'text-accent-ink/85' : 'text-muted'
                          }`}
                        >
                          ({pill.count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {statusPills.map((pill) => {
                  const active = pill.key === activeStatusKey;
                  const tone = pill.tone ?? 'dark';
                  const cls = BADGE_PILL_STYLES[tone];
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => onStatusChange(pill.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1 whitespace-nowrap ${
                        active ? cls.active : cls.idle
                      }`}
                    >
                      <span>{t(pill.label)}</span>
                      {pill.count !== undefined && (
                        <span className="tabular-nums opacity-90">({pill.count})</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(onSearchChange || (statusPills && statusPills.length > 0)) &&
            (quickSelect ||
              (sortOptions && sortOptions.length > 0) ||
              hasExpandableFilters ||
              onExport ||
              secondaryAction ||
              primaryAction) && (
              <span className="hidden xl:block h-6 w-px bg-line mr-0.5 shrink-0" aria-hidden="true" />
            )}

          {/* Quick inline dropdown beside status pills */}
          {quickSelect && (
            <div className="w-full sm:w-44 min-w-0">
              <Select
                pill
                clearable
                placeholder={quickSelect.placeholder}
                value={quickSelect.value}
                options={quickSelect.options}
                onChange={(e) => quickSelect.onChange(e.target.value)}
              />
            </div>
          )}

          {/* Sort Pill */}
          {sortOptions && sortOptions.length > 0 && onSortChange && (
            <div className="inline-flex items-center gap-1 px-3 h-9 rounded-full border border-input-border bg-surface text-xs text-heading">
              <ArrowUpDown className="w-3.5 h-3.5 text-secondary shrink-0" />
              <select
                value={sortValue}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label={t('Sort by')}
                className="bg-transparent text-xs font-medium text-heading focus:outline-none pr-1 cursor-pointer"
              >
                {sortOptions.map((opt) => (
                  <option key={String(opt.value)} value={String(opt.value)}>
                    {t(opt.label)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Collapsible Filters Toggle Pill */}
          {hasExpandableFilters && (
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`h-9 px-3.5 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 shrink-0 ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-accent bg-accent-soft text-accent-text'
                  : 'border-input-border bg-surface text-heading hover:bg-elevated'
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Filters')}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-accent text-accent-ink text-[10px] leading-tight tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          {/* Export CSV Pill */}
          {onExport && (
            <button
              type="button"
              onClick={onExport}
              disabled={exportDisabled}
              className="h-9 px-3.5 rounded-full text-xs font-semibold border border-input-border bg-surface text-heading hover:bg-elevated disabled:opacity-45 disabled:pointer-events-none transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span>{t('Export')}</span>
            </button>
          )}

          {secondaryAction}
          {primaryAction}
        </div>
      </div>

      {/* Row 2A: Expenses Style Scrollable Category Count Chips */}
      {showRow2Categories && onCategoryChange && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-line/60">
          {categoryChips!.map((chip) => {
            const active = chip.key === activeCategoryKey;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onCategoryChange(chip.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-sidebar text-sidebar-text border-sidebar shadow-sm'
                    : 'bg-elevated text-secondary border-line hover:text-heading hover:border-line-strong'
                }`}
              >
                <span className="uppercase tracking-wide">{t(chip.label)}</span>
                {chip.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-sidebar-text' : 'bg-surface text-heading border border-line'
                    }`}
                  >
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Row 2B: Jobs Style Labelled Pill Filter Grid */}
      {showRow2Slots && (
        <div className="pt-2.5 border-t border-line/70 flex flex-col lg:flex-row lg:items-end justify-between gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-1">
            {filterSlots!.map((slot) => (
              <div key={slot.key} className="min-w-0 space-y-1">
                <span className="block px-1 text-[10px] font-bold uppercase tracking-wider text-secondary truncate">
                  {t(slot.label)}
                </span>
                {slot.node}
              </div>
            ))}
          </div>
          {onClearFilters && activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="h-9 px-3 rounded-full text-xs font-medium text-danger-text hover:bg-danger/10 transition-colors inline-flex items-center gap-1 shrink-0 self-start lg:self-end"
            >
              <X className="w-3.5 h-3.5" />
              {t('Clear Filters')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
