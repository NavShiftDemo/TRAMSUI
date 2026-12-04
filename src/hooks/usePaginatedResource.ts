import { useCallback, useEffect, useState } from 'react';
import { PagedResult, PaginationQuery } from '@/types';
import { extractErrorMessage } from '@/utils';
import { useAuthStore, useToastStore } from '@/store';

export function usePaginatedResource<T, TFilter extends PaginationQuery = PaginationQuery>(
  fetcher: (query: TFilter) => Promise<PagedResult<T>>,
  initialExtraFilters?: Partial<TFilter>,
  initialPageSize = 10
) {
  const toastError = useToastStore((s) => s.error);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const [data, setData] = useState<PagedResult<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearch] = useState('');
  const [extraFilters, setExtraFilters] = useState<Partial<TFilter>>(initialExtraFilters || {});
  const [reloadTick, setReloadTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = {
        ...extraFilters,
        pageNumber,
        pageSize,
        search: search.trim() || undefined,
      } as TFilter;
      const res = await fetcher(query);
      setData(res);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to load data.'));
    } finally {
      setLoading(false);
    }
  }, [fetcher, extraFilters, pageNumber, pageSize, search, toastError, reloadTick, activeTenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearchChange = useCallback((val: string) => {
    setPageNumber(1);
    setSearch(val);
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageNumber(1);
    setPageSize(size);
  }, []);

  const updateFilter = useCallback((patch: Partial<TFilter>) => {
    setPageNumber(1);
    setExtraFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const refresh = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return {
    data,
    loading,
    pageNumber,
    setPageNumber,
    pageSize,
    search,
    extraFilters,
    handleSearchChange,
    handlePageSizeChange,
    updateFilter,
    refresh,
  };
}
