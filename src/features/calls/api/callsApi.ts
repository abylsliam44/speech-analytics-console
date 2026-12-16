import { baseApi } from '@/shared/api/baseApi';
import type { CallDetail, CallSummary, CallsQuery, Paginated, ReviewFlagRequest } from '@/shared/api/contracts';
import { flagReviewed } from '@/shared/model/events';

export const callsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCalls: build.query<Paginated<CallSummary>, CallsQuery>({
      query: (params) => ({ url: '/calls', params }),
      providesTags: (result) => [
        'CallList',
        ...(result?.items.map((c) => ({ type: 'Call' as const, id: c.id })) ?? []),
      ],
    }),

    getCall: build.query<CallDetail, string>({
      query: (id) => `/calls/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Call', id }],
    }),

    reviewFlag: build.mutation<CallDetail, ReviewFlagRequest>({
      query: ({ callId, flagId, ...body }) => ({
        url: `/calls/${callId}/flags/${flagId}/review`,
        method: 'POST',
        body,
      }),
      /**
       * Predictable update in three steps:
       * 1) optimistic patch of the cached call → the UI reacts instantly;
       * 2) on success, replace the cache with the server's authoritative version
       *    and broadcast a domain event for other features;
       * 3) on failure, roll back the patch.
       */
      async onQueryStarted({ callId, flagId, status, correction }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          callsApi.util.updateQueryData('getCall', callId, (draft) => {
            const flag = draft.flags.find((f) => f.id === flagId);
            if (!flag) return;
            flag.status = status;
            flag.correction = status === 'confirmed' ? correction ?? flag.suggestion : undefined;
            draft.flagsPending = draft.flags.filter((f) => f.status === 'pending').length;
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(callsApi.util.upsertQueryData('getCall', callId, data));
          const flag = data.flags.find((f) => f.id === flagId);
          dispatch(
            flagReviewed({
              callId,
              flagId,
              status,
              impact: flag?.impact ?? 'intent',
              remainingInCall: data.flags.filter((f) => f.status === 'pending').length,
            }),
          );
        } catch {
          patch.undo();
        }
      },
      // list, dashboard and notifications are stale after a review → refetch them
      invalidatesTags: (_r, error) => (error ? [] : ['CallList', 'Stats', 'Notifications']),
    }),
  }),
});

export const { useGetCallsQuery, useGetCallQuery, useReviewFlagMutation } = callsApi;
