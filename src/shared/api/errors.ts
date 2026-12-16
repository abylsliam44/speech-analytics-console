import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

/** Normalises any RTK Query error into a human-readable message for the UI. */
export function getErrorMessage(error: FetchBaseQueryError | SerializedError | undefined): string {
  if (!error) return 'Unknown error';
  if ('status' in error) {
    if (error.status === 'FETCH_ERROR') return 'Network error: the server is unreachable.';
    if (error.status === 'TIMEOUT_ERROR') return 'The request timed out.';
    const data = error.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    return `Request failed (${String(error.status)})`;
  }
  return error.message ?? 'Unexpected error';
}
