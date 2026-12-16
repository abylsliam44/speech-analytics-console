import type { ReactNode } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';
import { getErrorMessage } from '@/shared/api/errors';
import { EmptyState, ErrorState, Skeleton } from './components';

interface QueryStateProps<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching?: boolean;
  error?: FetchBaseQueryError | SerializedError;
  onRetry?: () => void;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  loading?: ReactNode;
  children: (data: T) => ReactNode;
}

/**
 * One place that renders the loading → error → empty → success lifecycle of an
 * async request. Every container uses it, so the states look and behave the same
 * across features and are not re-implemented per screen.
 */
export function QueryState<T>({ data, isLoading, isFetching, error, onRetry, isEmpty, empty, loading, children }: QueryStateProps<T>) {
  if (isLoading) return <>{loading ?? <Skeleton height={18} count={5} />}</>;
  if (error && data === undefined) return <ErrorState message={getErrorMessage(error)} onRetry={onRetry} />;
  if (data === undefined) return null;
  if (isEmpty?.(data)) return <>{empty ?? <EmptyState title="Nothing here yet" />}</>;
  return (
    <div className={isFetching ? 'ui-refetching' : undefined} aria-busy={isFetching || undefined}>
      {children(data)}
    </div>
  );
}
