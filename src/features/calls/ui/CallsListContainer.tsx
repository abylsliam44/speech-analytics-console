import { useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, Pagination, QueryState, Skeleton } from '@/shared/ui';
import { useGetCallsQuery } from '../api/callsApi';
import { useCallFilters } from '../hooks/useCallFilters';
import { CallsFilters } from './CallsFilters';
import { CallsTable } from './CallsTable';
import styles from './calls.module.css';

/** Container: binds URL filters → API query → presenters. */
export function CallsListContainer() {
  const navigate = useNavigate();
  const { filters, query, searchInput, setSearchInput, change, setPage, reset, isFiltered } = useCallFilters();
  const { data, isLoading, isFetching, error, refetch } = useGetCallsQuery(query);

  return (
    <Card padded={false}>
      <CallsFilters
        filters={filters}
        searchInput={searchInput}
        onSearchInput={setSearchInput}
        onChange={change}
        onReset={reset}
        isFiltered={isFiltered}
      />
      <QueryState
        data={data}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={refetch}
        loading={
          <div className={styles.loadingPad}>
            <Skeleton height={40} count={8} />
          </div>
        }
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title="No calls match these filters"
            text="Try another search term or reset the filters."
            action={
              <Button variant="secondary" size="sm" onClick={reset}>
                Reset filters
              </Button>
            }
          />
        }
      >
        {(page) => (
          <>
            <CallsTable items={page.items} onOpen={(id) => navigate(`/calls/${id}`)} />
            <Pagination page={page.page} pageSize={page.pageSize} total={page.total} onChange={setPage} />
          </>
        )}
      </QueryState>
    </Card>
  );
}
