import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronsUpDown,
  Mic,
  MicOff,
  Pencil,
  Trash2,
} from 'lucide-react';
import { UI_TIMING } from '@/constants';
import { PagedResult } from '@/types';
import { useTranslation } from '@/hooks/useTranslation';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { translateReactNode } from '@/utils';
import { EmptyState, Spinner } from '../feedback';

export interface ColumnDef<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: PagedResult<T> | null;
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  pageNumber: number;
  pageSize: number;
  search?: string;
  searchPlaceholder?: string;
  onSearchChange?: (val: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  filters?: React.ReactNode;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  canEditRow?: (row: T) => boolean;
  canDeleteRow?: (row: T) => boolean;
  renderActions?: (row: T) => React.ReactNode;
  emptyTitle?: string;
  selectedRowKey?: string | number | null;
  onRowClick?: (row: T) => void;
  variant?: 'standalone' | 'embedded';
  pageSizeOptions?: number[];
  flat?: boolean;
  hideToolbar?: boolean;
  /** Pin table toolbar & desktop column header while scrolling (defaults to true). */
  stickyHeader?: boolean;
  /** Render continuous 1-based serial number column (defaults to true). */
  showSerialNumber?: boolean;
}

function getDataTableStickyTopPx(el: HTMLElement | null): number {
  if (typeof window === 'undefined') return 56;
  const target = el ?? document.documentElement;
  const cs = getComputedStyle(target);
  const headerH = parseFloat(cs.getPropertyValue('--trams-header-h')) || 56;
  const tabsH = parseFloat(cs.getPropertyValue('--trams-tabs-h')) || 0;
  const toolbarH = parseFloat(cs.getPropertyValue('--trams-toolbar-h')) || 0;
  const sectionBarH = parseFloat(cs.getPropertyValue('--trams-section-bar-h')) || 0;
  return headerH + tabsH + toolbarH + sectionBarH;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  pageNumber,
  pageSize,
  search = '',
  searchPlaceholder = 'Search...',
  onSearchChange,
  onPageChange,
  onPageSizeChange,
  filters,
  onEdit,
  onDelete,
  canEditRow,
  canDeleteRow,
  renderActions,
  emptyTitle,
  selectedRowKey,
  onRowClick,
  variant = 'standalone',
  pageSizeOptions = [5, 10, 20, 50, 100],
  flat = false,
  hideToolbar = false,
  stickyHeader = true,
  showSerialNumber = true,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState(search);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const dtToolbarRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const stickyHeadScrollRef = useRef<HTMLDivElement | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const syncingScrollRef = useRef<'body' | 'head' | null>(null);

  const [colWidths, setColWidths] = useState<number[]>([]);
  const [tableWidth, setTableWidth] = useState<number>(0);
  const [dtToolbarH, setDtToolbarH] = useState<number>(0);
  const [canStickDtToolbar, setCanStickDtToolbar] = useState<boolean>(false);
  const [isDtToolbarStuck, setIsDtToolbarStuck] = useState<boolean>(false);
  const [isHeadStuck, setIsHeadStuck] = useState<boolean>(false);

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
    }, UI_TIMING.SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const hasActions = Boolean(onEdit || onDelete || renderActions);
  const isEmbedded = variant === 'embedded';
  const serialOffset = (Math.max(1, pageNumber) - 1) * pageSize;

  const startItem = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, pageNumber * pageSize);

  const primaryCol = columns[0];
  const detailCols = columns.slice(1);

  const hasInnerToolbar = Boolean(!hideToolbar && (onSearchChange || onPageSizeChange || filters));

  const measureColumns = useCallback(() => {
    const thead = theadRef.current;
    const table = tableRef.current;
    if (!thead || !table) return;
    const ths = Array.from(thead.querySelectorAll<HTMLTableCellElement>('tr > th'));
    if (ths.length === 0) return;
    const widths = ths.map((th) => th.getBoundingClientRect().width);
    const total = table.getBoundingClientRect().width;
    setColWidths((prev) =>
      prev.length === widths.length && prev.every((w, i) => Math.abs(w - widths[i]) < 0.5)
        ? prev
        : widths
    );
    setTableWidth((prev) => (Math.abs(prev - total) < 0.5 ? prev : total));
  }, []);

  const recomputeSticky = useCallback(() => {
    if (!stickyHeader || typeof window === 'undefined') {
      setCanStickDtToolbar(false);
      setIsDtToolbarStuck(false);
      setIsHeadStuck(false);
      setDtToolbarH(0);
      return;
    }

    const isMdUp = window.innerWidth >= 768;
    const baseTop = getDataTableStickyTopPx(cardRef.current);

    let effectiveDtToolbarH = 0;
    const dtBarEl = dtToolbarRef.current;
    if (hasInnerToolbar && dtBarEl && isMdUp) {
      const barRect = dtBarEl.getBoundingClientRect();
      const allowBar = baseTop + barRect.height <= window.innerHeight * 0.5;
      setCanStickDtToolbar(allowBar);
      effectiveDtToolbarH = allowBar ? Math.round(barRect.height) : 0;
      setDtToolbarH(effectiveDtToolbarH);
      setIsDtToolbarStuck(allowBar && barRect.top <= baseTop + 2 && window.scrollY > 2);
    } else {
      setCanStickDtToolbar(false);
      setDtToolbarH(0);
      setIsDtToolbarStuck(false);
    }

    const thead = theadRef.current;
    const table = tableRef.current;
    if (!isMdUp || !thead || !table || items.length === 0) {
      setIsHeadStuck(false);
      return;
    }

    const headOffset = baseTop + effectiveDtToolbarH;
    const gapOffset = flat ? 0 : 8;
    const theadRect = thead.getBoundingClientRect();
    const tableRect = table.getBoundingClientRect();
    const shouldStickHead =
      theadRect.height > 0 &&
      theadRect.top < headOffset + gapOffset &&
      tableRect.bottom > headOffset + gapOffset + theadRect.height + 28;
    setIsHeadStuck(shouldStickHead);
  }, [stickyHeader, hasInnerToolbar, items.length, flat]);

  useEffect(() => {
    measureColumns();
    recomputeSticky();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measureColumns();
            recomputeSticky();
          })
        : null;

    if (ro) {
      if (tableRef.current) ro.observe(tableRef.current);
      if (tableScrollRef.current) ro.observe(tableScrollRef.current);
      if (dtToolbarRef.current) ro.observe(dtToolbarRef.current);
      if (cardRef.current) ro.observe(cardRef.current);
    }

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => recomputeSticky())
        : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    if (cardRef.current && mo) {
      mo.observe(cardRef.current, { attributes: true, attributeFilter: ['style'] });
    }

    window.addEventListener('scroll', recomputeSticky, { passive: true });
    window.addEventListener('resize', measureColumns);
    window.addEventListener('resize', recomputeSticky);

    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('scroll', recomputeSticky);
      window.removeEventListener('resize', measureColumns);
      window.removeEventListener('resize', recomputeSticky);
    };
  }, [measureColumns, recomputeSticky, columns, items.length, loading, hasActions, showSerialNumber]);

  useLayoutEffect(() => {
    if (isHeadStuck) {
      measureColumns();
      if (stickyHeadScrollRef.current && tableScrollRef.current) {
        stickyHeadScrollRef.current.scrollLeft = tableScrollRef.current.scrollLeft;
      }
    }
  }, [isHeadStuck, measureColumns, colWidths]);

  const handleBodyScroll = () => {
    if (syncingScrollRef.current === 'head') return;
    const bodyEl = tableScrollRef.current;
    const headEl = stickyHeadScrollRef.current;
    if (!bodyEl || !headEl) return;
    syncingScrollRef.current = 'body';
    headEl.scrollLeft = bodyEl.scrollLeft;
    requestAnimationFrame(() => {
      syncingScrollRef.current = null;
    });
  };

  const handleStickyHeadScroll = () => {
    if (syncingScrollRef.current === 'body') return;
    const headEl = stickyHeadScrollRef.current;
    const bodyEl = tableScrollRef.current;
    if (!headEl || !bodyEl) return;
    syncingScrollRef.current = 'head';
    bodyEl.scrollLeft = headEl.scrollLeft;
    requestAnimationFrame(() => {
      syncingScrollRef.current = null;
    });
  };

  const pageNumbers: number[] = [];
  const startPage = Math.max(1, pageNumber - 1);
  const endPage = Math.min(totalPages, startPage + 2);
  const adjustedStart = Math.max(1, endPage - 2);
  for (let p = adjustedStart; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  const renderRowActions = (row: T) => {
    const allowEdit = Boolean(onEdit && (!canEditRow || canEditRow(row)));
    const allowDelete = Boolean(onDelete && (!canDeleteRow || canDeleteRow(row)));
    if (!renderActions && !allowEdit && !allowDelete) return null;
    return (
      <div className="inline-flex items-center gap-1">
        {renderActions && renderActions(row)}
        {allowEdit && onEdit && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(row);
            }}
            className="min-h-[34px] min-w-[34px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-1.5 rounded-md text-accent-text hover:bg-accent-soft transition-colors"
            title={t('Edit')}
            aria-label={t('Edit')}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        {allowDelete && onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(row);
            }}
            className="min-h-[34px] min-w-[34px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-1.5 rounded-md text-danger-text hover:bg-danger/10 transition-colors"
            title={t('Delete')}
            aria-label={t('Delete')}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      ref={cardRef}
      style={
        canStickDtToolbar
          ? ({ '--trams-dt-toolbar-h': `${dtToolbarH}px` } as React.CSSProperties)
          : undefined
      }
      className={
        flat
          ? 'bg-surface overflow-x-clip'
          : 'bg-surface border border-line rounded-xl shadow-card overflow-x-clip'
      }
    >
      {/* DataTables-style Clean Top Controls (Show X entries / Search:) */}
      {hasInnerToolbar && (
        <div
          ref={dtToolbarRef}
          style={
            canStickDtToolbar
              ? {
                  top: 'calc(var(--trams-header-h, 56px) + var(--trams-tabs-h, 0px) + var(--trams-toolbar-h, 0px) + var(--trams-section-bar-h, 0px))',
                }
              : undefined
          }
          className={`px-4 py-3.5 space-y-3 bg-surface ${
            !flat ? 'rounded-t-xl' : ''
          } ${
            canStickDtToolbar
              ? `sticky z-[12] ${
                  isDtToolbarStuck ? 'border-b border-line shadow-sm' : ''
                }`
              : ''
          }`}
        >
          {(onSearchChange || onPageSizeChange) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {onPageSizeChange ? (
                <label className="inline-flex items-center gap-2 text-[13px] text-secondary shrink-0">
                  <span>{t('Show')}</span>
                  <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="min-h-[34px] px-2 py-1 border border-input-border rounded-md bg-input-bg text-heading font-medium text-[13px] hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition tabular-nums"
                  >
                    {pageSizeOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <span>{t('entries')}</span>
                </label>
              ) : (
                <span />
              )}

              {onSearchChange && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-[13px] text-secondary font-medium shrink-0">
                    {t('Search:')}
                  </span>
                  <div className="relative flex-1 sm:w-56 md:w-64">
                    <input
                      type="text"
                      value={localSearch}
                      onChange={(e) => setLocalSearch(e.target.value)}
                      placeholder={t(searchPlaceholder)}
                      aria-label={t(searchPlaceholder)}
                      className={`w-full px-2.5 ${
                        isVoiceSupported ? 'pr-8' : 'pr-2.5'
                      } min-h-[34px] py-1.5 text-[13px] border border-input-border rounded-md bg-input-bg text-ink placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition`}
                    />
                    {isVoiceSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceSearch}
                        title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                        aria-label={t('Voice input')}
                        className={`absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[26px] min-w-[26px] inline-flex items-center justify-center p-1 rounded transition ${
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
                </div>
              )}
            </div>
          )}

          {filters && (
            <div className="w-full pt-2 border-t border-line/70 flex flex-wrap items-end gap-2">
              {filters}
            </div>
          )}
        </div>
      )}

      <div className="relative min-h-[140px]">
        {loading && (
          <div className="absolute inset-0 bg-surface/90 z-10 flex items-center justify-center p-4">
            <Spinner />
          </div>
        )}

        {items.length > 0 && stickyHeader && (
          <div
            aria-hidden={!isHeadStuck}
            style={{
              top: 'calc(var(--trams-header-h, 56px) + var(--trams-tabs-h, 0px) + var(--trams-toolbar-h, 0px) + var(--trams-section-bar-h, 0px) + var(--trams-dt-toolbar-h, 0px))',
            }}
            className={`hidden md:block sticky z-[11] h-0 overflow-visible pointer-events-none transition-opacity duration-100 ${
              isHeadStuck ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className={flat ? '' : 'pt-2 bg-canvas'}>
              <div
                className={`overflow-hidden ${
                  isEmbedded
                    ? 'bg-surface border-b border-line shadow-sm'
                    : flat
                      ? 'bg-table-sky border-b border-line shadow-sm'
                      : 'rounded-t-xl border border-line bg-table-sky shadow-md'
                } ${isHeadStuck ? 'pointer-events-auto' : 'pointer-events-none'}`}
              >
                <div
                  ref={stickyHeadScrollRef}
                  onScroll={handleStickyHeadScroll}
                  className={`overflow-x-auto no-scrollbar ${isEmbedded ? 'px-4' : ''}`}
                >
                  <table
                    style={
                      tableWidth > 0
                        ? { width: `${tableWidth}px`, minWidth: '100%' }
                        : undefined
                    }
                    className={`w-full text-left border-collapse table-fixed ${
                      isEmbedded ? 'border border-line rounded-t-lg overflow-hidden' : ''
                    }`}
                  >
                    {colWidths.length > 0 && (
                      <colgroup>
                        {colWidths.map((w, idx) => (
                          <col
                            key={idx}
                            style={{
                              width: `${w}px`,
                              minWidth: `${w}px`,
                              maxWidth: `${w}px`,
                            }}
                          />
                        ))}
                      </colgroup>
                    )}
                    <thead>
                      <tr
                        className={
                          isEmbedded
                            ? 'bg-table-subtle text-[11px] font-semibold uppercase tracking-wide text-secondary'
                            : 'bg-table-sky text-[13px] font-semibold text-heading'
                        }
                      >
                        {showSerialNumber && (
                          <th className="w-14 min-w-[54px] px-3 py-3 text-center whitespace-nowrap leading-snug border-r border-line/60">
                            {t('S.No')}
                          </th>
                        )}
                        {columns.map((col) => (
                          <th
                            key={`sticky-${col.key}`}
                            className={`px-3.5 lg:px-4 py-3 whitespace-nowrap leading-snug ${col.className || ''}`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <span>{t(col.header)}</span>
                              {isEmbedded && (
                                <ChevronsUpDown className="w-3 h-3 text-muted/65 shrink-0" />
                              )}
                            </span>
                          </th>
                        ))}
                        {hasActions && (
                          <th
                            className={`sticky right-0 px-3.5 lg:px-4 py-3 text-right whitespace-nowrap shadow-[-6px_0_12px_-6px_var(--trams-shadow-edge)] ${
                              isEmbedded ? 'bg-table-subtle' : 'bg-table-sky'
                            }`}
                          >
                            {t('Actions')}
                          </th>
                        )}
                      </tr>
                    </thead>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {items.length === 0 && !loading && !isEmbedded ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <>
            {/* Mobile & Portrait Card List (< 768px) */}
            <div className="md:hidden divide-y divide-line border-t border-line">
              {items.length === 0 ? (
                <div className="p-6 text-center text-[13px] text-secondary">
                  {t(emptyTitle || 'No data available')}
                </div>
              ) : (
                items.map((row, rowIndex) => {
                  const key = rowKey(row);
                  const serialNumber = serialOffset + rowIndex + 1;
                  const isSelected =
                    selectedRowKey !== undefined &&
                    selectedRowKey !== null &&
                    key === selectedRowKey;
                  return (
                    <div
                      key={key}
                      onClick={
                        onRowClick
                          ? (e) => {
                              if (
                                e.target instanceof Element &&
                                e.target.closest('button, a, input, select, textarea, label, [role="button"]')
                              ) {
                                return;
                              }
                              onRowClick(row);
                            }
                          : undefined
                      }
                      className={`p-3.5 space-y-2.5 transition-colors ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${isSelected ? 'bg-accent-soft/80' : 'hover:bg-elevated'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {(showSerialNumber || primaryCol) && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {showSerialNumber && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-elevated border border-line text-[11px] font-semibold text-heading tabular-nums shrink-0">
                                  <span>{t('S.No')}</span>
                                  <span>{serialNumber}</span>
                                </span>
                              )}
                              {primaryCol && (
                                <span className="text-[11px] font-medium text-secondary">
                                  {t(primaryCol.header)}
                                </span>
                              )}
                            </div>
                          )}
                          {primaryCol && (
                            <div className="text-sm font-medium text-heading mt-0.5 break-words [overflow-wrap:anywhere]">
                              {translateReactNode(primaryCol.render(row), t)}
                            </div>
                          )}
                        </div>
                        {hasActions && (
                          <div className="shrink-0 -mr-1">{renderRowActions(row)}</div>
                        )}
                      </div>

                      {detailCols.length > 0 && (
                        <dl className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-line">
                          {detailCols.map((col) => (
                            <div key={col.key} className="min-w-0">
                              <dt className="text-[11px] font-medium text-secondary break-words">
                                {t(col.header)}
                              </dt>
                              <dd className="text-[13px] text-ink mt-0.5 break-words [overflow-wrap:anywhere]">
                                {translateReactNode(col.render(row), t)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Tablet, Laptop & Desktop Table (>= 768px) */}
            <div
              ref={tableScrollRef}
              onScroll={handleBodyScroll}
              className={`hidden md:block overflow-x-auto ${isEmbedded ? 'px-4' : ''} ${
                !flat && hideToolbar ? 'rounded-t-[11px]' : ''
              }`}
            >
              <table
                ref={tableRef}
                className={`w-full text-left border-collapse ${
                  isEmbedded ? 'border border-line rounded-lg overflow-hidden' : ''
                }`}
              >
                <thead ref={theadRef}>
                  <tr
                    className={
                      isEmbedded
                        ? 'bg-table-subtle border-b border-line text-[11px] font-semibold uppercase tracking-wide text-secondary'
                        : hideToolbar
                        ? 'bg-table-sky border-b border-line text-[13px] font-semibold text-heading'
                        : 'bg-table-sky border-y border-line text-[13px] font-semibold text-heading'
                    }
                  >
                    {showSerialNumber && (
                      <th className="w-14 min-w-[54px] px-3 py-3 text-center whitespace-nowrap leading-snug border-r border-line/60">
                        {t('S.No')}
                      </th>
                    )}
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3.5 lg:px-4 py-3 whitespace-nowrap leading-snug ${col.className || ''}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span>{t(col.header)}</span>
                          {isEmbedded && (
                            <ChevronsUpDown className="w-3 h-3 text-muted/65 shrink-0" />
                          )}
                        </span>
                      </th>
                    ))}
                    {hasActions && (
                      <th
                        className={`sticky right-0 px-3.5 lg:px-4 py-3 text-right whitespace-nowrap shadow-[-6px_0_12px_-6px_var(--trams-shadow-edge)] ${
                          isEmbedded ? 'bg-table-subtle' : 'bg-table-sky'
                        }`}
                      >
                        {t('Actions')}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[13px] font-normal text-ink">
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length + (showSerialNumber ? 1 : 0) + (hasActions ? 1 : 0)}
                        className="px-4 py-7 text-center text-[13px] text-secondary bg-surface"
                      >
                        {t(emptyTitle || 'No data available')}
                      </td>
                    </tr>
                  ) : (
                    items.map((row, rowIndex) => {
                      const key = rowKey(row);
                      const serialNumber = serialOffset + rowIndex + 1;
                      const isSelected =
                        selectedRowKey !== undefined &&
                        selectedRowKey !== null &&
                        key === selectedRowKey;
                      return (
                        <tr
                          key={key}
                          onClick={
                            onRowClick
                              ? (e) => {
                                  if (
                                    e.target instanceof Element &&
                                    e.target.closest('button, a, input, select, textarea, label, [role="button"]')
                                  ) {
                                    return;
                                  }
                                  onRowClick(row);
                                }
                              : undefined
                          }
                          className={`group transition-colors ${
                            onRowClick ? 'cursor-pointer' : ''
                          } ${
                            isSelected
                              ? 'bg-accent-soft'
                              : 'odd:bg-surface even:bg-table-stripe hover:bg-accent-soft/40'
                          }`}
                        >
                          {showSerialNumber && (
                            <td className="w-14 min-w-[54px] px-3 py-3 text-center align-middle whitespace-nowrap border-r border-line/60">
                              <span className="inline-flex items-center justify-center min-w-[26px] px-1.5 py-0.5 rounded-md bg-elevated border border-line text-[12px] font-semibold text-heading tabular-nums">
                                {serialNumber}
                              </span>
                            </td>
                          )}
                          {columns.map((col) => (
                            <td
                              key={col.key}
                              className={`px-3.5 lg:px-4 py-3 align-middle ${col.className || ''}`}
                            >
                              {translateReactNode(col.render(row), t)}
                            </td>
                          ))}
                          {hasActions && (
                            <td
                              className={`sticky right-0 px-3.5 lg:px-4 py-3 text-right align-middle whitespace-nowrap shadow-[-6px_0_12px_-6px_var(--trams-shadow-edge)] transition-colors ${
                                isSelected
                                  ? 'bg-accent-soft'
                                  : 'bg-surface group-even:bg-table-stripe group-hover:bg-accent-soft/40'
                              }`}
                            >
                              {renderRowActions(row)}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* DataTables-style Clean White Footer */}
      <div
        className={`px-4 py-3.5 border-t border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-secondary tabular-nums ${
          !flat ? 'rounded-b-xl' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {hideToolbar && onPageSizeChange && (
            <label className="inline-flex items-center gap-1.5 text-[12px] text-secondary shrink-0">
              <span>{t('Show')}</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-[30px] px-2 py-0.5 border border-input-border rounded-full bg-input-bg text-heading font-medium text-[12px] hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition tabular-nums"
              >
                {pageSizeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <span>{t('entries')}</span>
            </label>
          )}
          <span>
            {t('Showing')} {startItem} {t('to')} {endItem} {t('of')} {totalCount} {t('entries')}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            className="min-h-[34px] px-3 py-1 rounded-md text-[13px] font-medium text-ink hover:bg-elevated disabled:text-disabled disabled:pointer-events-none transition-colors"
          >
            {t('Previous')}
          </button>

          {pageNumbers.map((num) => {
            const isCurrent = num === pageNumber;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-md text-[13px] transition-colors ${
                  isCurrent
                    ? 'bg-elevated border border-line-strong text-heading font-semibold'
                    : 'text-secondary hover:bg-elevated hover:text-heading font-medium'
                }`}
              >
                {num}
              </button>
            );
          })}

          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(pageNumber + 1)}
            className="min-h-[34px] px-3 py-1 rounded-md text-[13px] font-medium text-ink hover:bg-elevated disabled:text-disabled disabled:pointer-events-none transition-colors"
          >
            {t('Next')}
          </button>
        </div>
      </div>
    </div>
  );
}
