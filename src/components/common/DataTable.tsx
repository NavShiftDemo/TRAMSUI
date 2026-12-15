import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Mic,
  MicOff,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';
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
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  pageNumber,
  pageSize,
  search = '',
  searchPlaceholder = 'Search records...',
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
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState(search);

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
    }, 320);
    return () => clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const hasActions = Boolean(onEdit || onDelete || renderActions);

  const startItem = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, pageNumber * pageSize);

  const primaryCol = columns[0];
  const detailCols = columns.slice(1);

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
            className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1.5 rounded-lg text-secondary hover:text-ink hover:bg-subtle transition-colors"
            title={t('Edit')}
            aria-label={t('Edit')}
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {allowDelete && onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(row);
            }}
            className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1.5 rounded-lg text-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
            title={t('Delete')}
            aria-label={t('Delete')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="bg-surface border border-line rounded-2xl shadow-card overflow-hidden">
      {(onSearchChange || filters) && (
        <div className="px-3.5 sm:px-4 py-3.5 border-b border-line bg-elevated flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          {onSearchChange && (
            <div className="relative w-full sm:flex-1 sm:min-w-[220px] sm:max-w-sm">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={t(searchPlaceholder)}
                className={`w-full pl-9 ${isVoiceSupported ? 'pr-9' : 'pr-3'} py-2 text-sm border border-line rounded-xl bg-surface text-ink placeholder:text-muted focus:border-accent-border focus:ring-2 focus:ring-accent/40 focus:outline-none transition`}
              />
              {isVoiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                  aria-label={t('Voice input')}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 min-h-[28px] min-w-[28px] inline-flex items-center justify-center p-1.5 rounded-lg transition ${
                    isVoiceListening
                      ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 animate-pulse'
                      : 'text-muted hover:text-accent-text hover:bg-accent-soft'
                  }`}
                >
                  {isVoiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          )}
          {filters && <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">{filters}</div>}
        </div>
      )}

      <div className="relative min-h-[180px]">
        {loading && (
          <div className="absolute inset-0 bg-surface/80 backdrop-blur-[2px] z-10 flex items-center justify-center p-4">
            <Spinner />
          </div>
        )}

        {items.length === 0 && !loading ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <>
            {/* Mobile & Portrait Card List (< 768px) */}
            <div className="md:hidden divide-y divide-line">
              {items.map((row) => {
                const key = rowKey(row);
                const isSelected = selectedRowKey !== undefined && selectedRowKey !== null && key === selectedRowKey;
                return (
                  <div
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`p-3.5 space-y-2.5 transition-colors ${onRowClick ? 'cursor-pointer' : ''
                      } ${isSelected ? 'bg-accent-soft/80' : 'hover:bg-accent-soft/45'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {primaryCol && (
                          <>
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
                              {t(primaryCol.header)}
                            </span>
                            <div className="text-sm font-medium text-ink mt-0.5 break-words">
                              {translateReactNode(primaryCol.render(row), t)}
                            </div>
                          </>
                        )}
                      </div>
                      {hasActions && <div className="shrink-0 -mr-1">{renderRowActions(row)}</div>}
                    </div>

                  {detailCols.length > 0 && (
                    <dl className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-3 gap-y-2.5 pt-2 border-t border-line">
                      {detailCols.map((col) => (
                        <div key={col.key} className="min-w-0">
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted break-words">
                            {t(col.header)}
                          </dt>
                          <dd className="text-xs text-secondary mt-0.5 break-words">
                            {translateReactNode(col.render(row), t)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );})}
            </div>

            {/* Tablet, Laptop & Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-elevated border-b border-line text-[11px] font-semibold text-secondary uppercase tracking-wider">
                    {columns.map((col) => (
                      <th key={col.key} className={`px-3 lg:px-4 py-3 whitespace-normal leading-snug ${col.className || ''}`}>
                        {t(col.header)}
                      </th>
                    ))}
                    {hasActions && (
                      <th className="sticky right-0 bg-elevated px-3 lg:px-4 py-3 text-right whitespace-nowrap shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.08)]">
                        {t('Actions')}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm text-ink">
                  {items.map((row) => {
                    const key = rowKey(row);
                    const isSelected = selectedRowKey !== undefined && selectedRowKey !== null && key === selectedRowKey;
                    return (
                    <tr
                      key={key}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${
                        isSelected ? 'bg-accent-soft/80' : 'hover:bg-accent-soft/50'
                      }`}
                    >
                      {columns.map((col) => (
                        <td key={col.key} className={`px-3 lg:px-4 py-3 align-middle ${col.className || ''}`}>
                          {translateReactNode(col.render(row), t)}
                        </td>
                      ))}
                      {hasActions && (
                        <td className="sticky right-0 bg-surface px-3 lg:px-4 py-3 text-right align-middle whitespace-nowrap shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.08)]">
                          {renderRowActions(row)}
                        </td>
                      )}
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Responsive Pagination Bar */}
      <div className="px-3.5 sm:px-4 py-3 border-t border-line bg-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-secondary tabular-nums">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
          <span>
            {t('Showing')} <strong className="text-ink font-semibold">{startItem}</strong>–
            <strong className="text-ink font-semibold">{endItem}</strong> {t('of')}{' '}
            <strong className="text-ink font-semibold">{totalCount}</strong> {t('records')}
          </span>
          {onPageSizeChange && (
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 border border-line rounded-lg bg-surface text-ink hover:border-line-strong focus:border-accent-border focus:ring-2 focus:ring-accent/40 focus:outline-none transition"
            >
              {[10, 20, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s} / {t('page')}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(1)}
            className="hidden min-[380px]:inline-flex min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 items-center justify-center p-2 lg:p-1.5 rounded-lg border border-line bg-surface text-ink hover:bg-subtle disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title={t('First page')}
            aria-label={t('First page')}
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1.5 rounded-lg border border-line bg-surface text-ink hover:bg-subtle disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title={t('Previous page')}
            aria-label={t('Previous page')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 sm:px-3 py-1 font-medium text-ink whitespace-nowrap">
            {t('Page')} {pageNumber} {t('of')} {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(pageNumber + 1)}
            className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-2 lg:p-1.5 rounded-lg border border-line bg-surface text-ink hover:bg-subtle disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title={t('Next page')}
            aria-label={t('Next page')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="hidden min-[380px]:inline-flex min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 items-center justify-center p-2 lg:p-1.5 rounded-lg border border-line bg-surface text-ink hover:bg-subtle disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title={t('Last page')}
            aria-label={t('Last page')}
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
