import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { env } from '@/shared/config/env';
import { getAuthToken } from './authToken';
import { sessionExpired } from '@/shared/model/events';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiBaseUrl,
  prepareHeaders: (headers) => {
    const token = getAuthToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

/**
 * Wraps the fetch base query: a 401 on an authenticated request ends the session via a
 * domain event. A 401 without a token (e.g. wrong password on login) is a normal error.
 */
const baseQueryWithSession: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const hadToken = Boolean(getAuthToken());
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401 && hadToken) {
    api.dispatch(sessionExpired());
  }
  return result;
};

/**
 * Single RTK Query API slice. Every feature injects its own endpoints
 * (features/<name>/api/*.ts), so the data-access layer is split by feature
 * while the cache, tags and middleware stay shared.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithSession,
  tagTypes: ['Me', 'Call', 'CallList', 'Stats', 'Notifications'],
  endpoints: () => ({}),
});
