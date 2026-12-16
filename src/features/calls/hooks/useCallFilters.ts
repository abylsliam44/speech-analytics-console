import { useEffect, useState } from 'react';
import type { CallsQuery } from '@/shared/api/contracts';
import { useDebouncedValue, useSearchParamsState } from '@/shared/hooks';

export const DEFAULT_FILTERS = {
  page: 1,
  search: '',
  risk: 'all',
  topic: 'all',
  status: 'all',
};

export type CallFilters = typeof DEFAULT_FILTERS;

/**
 * Filters live in the URL (shareable, back-button friendly). The search box is
 * debounced so typing does not fire a request per keystroke.
 */
export function useCallFilters() {
  const [filters, setFilters] = useSearchParamsState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  useEffect(() => {
    if (debouncedSearch !== filters.search) setFilters({ search: debouncedSearch, page: 1 });
  }, [debouncedSearch, filters.search, setFilters]);

  const query: CallsQuery = {
    page: filters.page,
    pageSize: 10,
    search: filters.search || undefined,
    risk: filters.risk as CallsQuery['risk'],
    topic: filters.topic as CallsQuery['topic'],
    status: filters.status as CallsQuery['status'],
  };

  const change = (patch: Partial<CallFilters>) => setFilters({ page: 1, ...patch });
  const reset = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
  };
  const isFiltered = filters.search !== '' || filters.risk !== 'all' || filters.topic !== 'all' || filters.status !== 'all';

  return { filters, query, searchInput, setSearchInput, change, setPage: (page: number) => setFilters({ page }), reset, isFiltered };
}
