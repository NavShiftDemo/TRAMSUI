import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Filter,
  Mic,
  MicOff,
  Search,
  X,
} from 'lucide-react';
import { UI_TIMING } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { Select, type OptionTone, type SelectOption } from '../ui';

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
  /** Status dropdown filter label prefix (defaults to 'Status'). */
  statusLabel?: string;
  /** Segmented vs badges kept for caller compatibility; FilterToolbarCard renders status choices as a compact dropdown. */
  statusPillVariant?: 'segmented' | 'badges';
  statusPills?: StatusPillOption[];
  activeStatusKey?: string;
  onStatusChange?: (key: string) => void;
  /** Category filter label prefix (defaults to 'Category'). */
  categoryLabel?: string;
  /** Category options rendered as a compact pill dropdown (Expenses style). */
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
  /** Pin search/status/filter bar at the top while scrolling on tablet/desktop (defaults to true). */
  sticky?: boolean;
}

function resolveStatusOptionTone(pill: StatusPillOption): OptionTone | undefined {
  if (pill.tone) return pill.tone;
  const k = pill.key.toLowerCase();
  const lbl = pill.label.toLowerCase();
  if (k === 'all' || k === '' || lbl.startsWith('all')) return 'dark';
  if (k === 'active' || lbl === 'active') return 'green';
  if (k === 'inactive' || lbl === 'inactive') return 'red';
  return undefined;
}

/** Separate rounded white search + status dropdown + filter toolbar card rendered above DataTables. */
export const FilterToolbarCard: React.FC<FilterToolbarCardProps> = ({
  search = '',
  searchPlaceholder = 'Search...',
  onSearchChange,
  statusLabel = 'Status',
  statusPillVariant: _statusPillVariant = 'segmented',
  statusPills,
  activeStatusKey,
  onStatusChange,
  categoryLabel = 'Category',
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
  sticky = true,
}) => {
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState(search);
  const [filtersOpen, setFiltersOpen] = useState(filtersAlwaysOpen);
  const stickyWrapperRef = useRef<HTMLDivElement | null>(null);
  const [canStickToolbar, setCanStickToolbar] = useState(false);
  const [isStuck, setIsStuck] = useState(false);

  const {
    isSupported: isVoiceSupported,
    isListening: isVoiceListening,
    toggleListening: toggleVoiceSearch,
  } = useVoiceInput({
    onResult: (transcript) => setLocalSearch(transcript),
  });

  useEffect(() => {
    const root = document.documentElement;
    if (!sticky) {
      root.style.setProperty('--trams-toolbar-h', '0px');
      setCanStickToolbar(false);
      setIsStuck(false);
      return;
    }

    const el = stickyWrapperRef.current;
    const syncStickyState = () => {
      if (!el) return;
      const isMdUp = window.innerWidth >= 768;
      const rect = el.getBoundingClientRect();
      const maxStickyHeight = Math.max(220, window.innerHeight * 0.46);
      const allowStick = isMdUp && rect.height <= maxStickyHeight;
      setCanStickToolbar(allowStick);
      root.style.setProperty('--trams-toolbar-h', allowStick ? `${Math.round(rect.height)}px` : '0px');

      if (!allowStick) {
        setIsStuck(false);
        return;
      }
      const cs = getComputedStyle(root);
      const headerH = parseFloat(cs.getPropertyValue('--trams-header-h')) || 56;
      const tabsH = parseFloat(cs.getPropertyValue('--trams-tabs-h')) || 0;
      const threshold = headerH + tabsH + 2;
      setIsStuck(rect.top <= threshold && window.scrollY > 2);
    };

    syncStickyState();
    const ro =
      typeof ResizeObserver !== 'undefined' && el
        ? new ResizeObserver(() => syncStickyState())
        : null;
    if (ro && el) ro.observe(el);

    window.addEventListener('scroll', syncStickyState, { passive: true });
    window.addEventListener('resize', syncStickyState);
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', syncStickyState);
      window.removeEventListener('resize', syncStickyState);
      root.style.setProperty('--trams-toolbar-h', '0px');
    };
  }, [sticky, filtersOpen]);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, UI_TIMING.SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  const hasStatusDropdown = Boolean(statusPills && statusPills.length > 0 && onStatusChange);
  const hasCategoryDropdown = Boolean(categoryChips && categoryChips.length > 0 && onCategoryChange);

  const defaultStatusKey = statusPills?.[0]?.key ?? '';
  const resolvedStatusKey = activeStatusKey ?? defaultStatusKey;
  const isStatusFiltered = hasStatusDropdown && resolvedStatusKey !== defaultStatusKey;
  const statusSelectOptions: SelectOption[] = (statusPills || []).map((pill) => ({
    value: pill.key,
    label: pill.label,
    count: pill.count,
    tone: resolveStatusOptionTone(pill),
  }));

  const defaultCategoryKey = categoryChips?.[0]?.key ?? '';
  const resolvedCategoryKey = activeCategoryKey ?? defaultCategoryKey;
  const isCategoryFiltered = hasCategoryDropdown && resolvedCategoryKey !== defaultCategoryKey;
  const categorySelectOptions: SelectOption[] = (categoryChips || []).map((chip, idx) => ({
    value: chip.key,
    label: chip.label,
    count: chip.count,
    tone: idx === 0 && (chip.key === '' || chip.key === 'all') ? 'dark' : 'blue',
  }));

  const hasExpandableFilters = Boolean(filterSlots && filterSlots.length > 0 && !filtersAlwaysOpen);
  const showRow2Slots = Boolean(
    filterSlots && filterSlots.length > 0 && (filtersAlwaysOpen || filtersOpen)
  );

  return (
    <div
      ref={stickyWrapperRef}
      style={
        canStickToolbar
          ? { top: 'calc(var(--trams-header-h, 56px) + var(--trams-tabs-h, 0px))' }
          : undefined
      }
      className={
        canStickToolbar
          ? 'sticky z-[13] -mx-1 px-1 -mt-2 pt-2 bg-canvas'
          : ''
      }
    >
      <div
        className={`bg-surface border rounded-2xl p-3 sm:p-4 space-y-3 transition-shadow duration-150 ${isStuck ? 'border-line-strong shadow-md' : 'border-line shadow-card'
          }`}
      >
        {/* Row 1: Pill Search | Status & Category Dropdowns | Sort | Filters | Export | Primary CTA */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap sm:items-center gap-2.5 flex-1 min-w-0">
            {onSearchChange && (
              <div className="relative flex-1 min-w-0 sm:min-w-[200px] lg:max-w-sm xl:max-w-md">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder={t(searchPlaceholder)}
                  aria-label={t(searchPlaceholder)}
                  className={`w-full h-10 pl-10 ${isVoiceSupported ? 'pr-9' : localSearch ? 'pr-8' : 'pr-4'
                    } text-sm border border-input-border rounded-full bg-input-bg text-ink placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition`}
                />
                {localSearch && !isVoiceListening && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalSearch('');
                      onSearchChange('');
                    }}
                    className={`absolute ${isVoiceSupported ? 'right-8' : 'right-2.5'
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
                    className={`absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-full transition ${isVoiceListening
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

            {onSearchChange && (hasStatusDropdown || hasCategoryDropdown) && (
              <span className="hidden lg:block h-6 w-px bg-line shrink-0" aria-hidden="true" />
            )}

            {/* Status Dropdown */}
            {hasStatusDropdown && (
              <div className="w-full sm:w-auto sm:min-w-[175px] shrink-0">
                <Select
                  compact
                  pill
                  clearable={false}
                  searchable={(statusPills?.length ?? 0) > 8}
                  active={isStatusFiltered}
                  prefixLabel={statusLabel}
                  aria-label={t(statusLabel)}
                  placeholder={statusPills?.[0]?.label || 'All'}
                  value={resolvedStatusKey}
                  options={statusSelectOptions}
                  translateOptions
                  onChange={(e) => onStatusChange?.(e.target.value)}
                />
              </div>
            )}

            {/* Category Dropdown */}
            {hasCategoryDropdown && (
              <div className="w-full sm:w-auto sm:min-w-[190px] shrink-0">
                <Select
                  compact
                  pill
                  clearable={false}
                  searchable={(categoryChips?.length ?? 0) > 6}
                  active={isCategoryFiltered}
                  prefixLabel={categoryLabel}
                  aria-label={t(categoryLabel)}
                  placeholder={categoryChips?.[0]?.label || 'All'}
                  value={resolvedCategoryKey}
                  options={categorySelectOptions}
                  onChange={(e) => onCategoryChange?.(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(onSearchChange || hasStatusDropdown || hasCategoryDropdown) &&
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
                className={`h-9 px-3.5 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 shrink-0 ${filtersOpen || activeFilterCount > 0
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

        {/* Row 2B: Labelled Pill Filter Grid */}
        {showRow2Slots && (
          <div className="pt-2.5 border-t border-line/70 flex flex-col lg:flex-row lg:items-end justify-between gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 flex-1 min-w-0">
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
    </div>
  );
};
