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
import { EmptyState, Spinner } from '../feedback';

function translateReactNode(
  node: React.ReactNode,
  t: (text: string) => string
): React.ReactNode {
  if (typeof node === 'string') {
    return t(node);
  }
  if (node === null || node === undefined || typeof node === 'number' || typeof node === 'boolean') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) => (
      <React.Fragment key={idx}>{translateReactNode(child, t)}</React.Fragment>
    ));
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    if (node.type === 'code' || node.type === 'pre' || node.type === 'kbd') {
      return node;
    }
    if (node.props.children !== undefined) {
      return React.cloneElement(node, undefined, translateReactNode(node.props.children, t));
    }
  }
  return node;
}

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
            onClick={() => onEdit(row)}
            className="p-2 md:p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title={t('Edit')}
            aria-label={t('Edit')}
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {allowDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(row)}
            className="p-2 md:p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      {(onSearchChange || filters) && (
        <div className="px-3.5 sm:px-4 py-3.5 border-b border-slate-100 bg-slate-50/40 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          {onSearchChange && (
            <div className="relative w-full sm:flex-1 sm:min-w-[220px] sm:max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={t(searchPlaceholder)}
                className={`w-full pl-9 ${isVoiceSupported ? 'pr-9' : 'pr-3'} py-2 text-sm border border-slate-200 rounded-xl bg-white placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none transition`}
              />
              {isVoiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  title={isVoiceListening ? t('Listening... Speak now') : t('Voice input')}
                  aria-label={t('Voice input')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg transition ${
                    isVoiceListening
                      ? 'bg-rose-100 text-rose-600 animate-pulse'
                      : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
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

      <div className="relative min-h-[160px]">
        {loading && (
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <Spinner />
          </div>
        )}

        {items.length === 0 && !loading ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <>
            {/* Mobile & Portrait Card List (< 768px) */}
            <div className="md:hidden divide-y divide-slate-100">
              {items.map((row) => (
                <div key={rowKey(row)} className="p-3.5 space-y-2.5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {primaryCol && (
                        <>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {t(primaryCol.header)}
                          </span>
                          <div className="text-sm font-medium text-slate-900 mt-0.5 break-words">
                            {translateReactNode(primaryCol.render(row), t)}
                          </div>
                        </>
                      )}
                    </div>
                    {hasActions && <div className="shrink-0 -mr-1">{renderRowActions(row)}</div>}
                  </div>

                  {detailCols.length > 0 && (
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-slate-100/80">
                      {detailCols.map((col) => (
                        <div key={col.key} className="min-w-0">
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                            {t(col.header)}
                          </dt>
                          <dd className="text-xs text-slate-700 mt-0.5 break-words">
                            {translateReactNode(col.render(row), t)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              ))}
            </div>

            {/* Tablet, Laptop & Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {columns.map((col) => (
                      <th key={col.key} className={`px-4 py-3 whitespace-nowrap ${col.className || ''}`}>
                        {t(col.header)}
                      </th>
                    ))}
                    {hasActions && <th className="px-4 py-3 text-right whitespace-nowrap">{t('Actions')}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {items.map((row) => (
                    <tr key={rowKey(row)} className="hover:bg-indigo-50/35 transition-colors">
                      {columns.map((col) => (
                        <td key={col.key} className={`px-4 py-3 align-middle ${col.className || ''}`}>
                          {translateReactNode(col.render(row), t)}
                        </td>
                      ))}
                      {hasActions && (
                        <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                          {renderRowActions(row)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Responsive Pagination Bar */}
      <div className="px-3.5 sm:px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 tabular-nums">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
          <span>
            {t('Showing')} <strong className="text-slate-900 font-semibold">{startItem}</strong>–
            <strong className="text-slate-900 font-semibold">{endItem}</strong> {t('of')}{' '}
            <strong className="text-slate-900 font-semibold">{totalCount}</strong> {t('records')}
          </span>
          {onPageSizeChange && (
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2.5 py-1.5 sm:py-1 border border-slate-200 rounded-lg bg-white text-slate-700 hover:border-slate-300 focus:border-indigo-500 focus:outline-none transition"
            >
              {[10, 20, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s} / page
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center justify-center sm:justify-end gap-1">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(1)}
            className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            title="First page"
            aria-label="First page"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            title="Previous page"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-3 py-1 font-medium text-slate-800">
            {t('Page')} {pageNumber} {t('of')} {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(pageNumber + 1)}
            className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            title="Next page"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            title="Last page"
            aria-label="Last page"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
