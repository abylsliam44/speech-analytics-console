import { baseApi } from '@/shared/api/baseApi';
import type { DashboardStats } from '@/shared/api/contracts';

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboardStats: build.query<DashboardStats, { days: number }>({
      query: ({ days }) => ({ url: '/stats/dashboard', params: { days } }),
      providesTags: ['Stats'],
    }),
  }),
});

export const { useGetDashboardStatsQuery } = dashboardApi;
