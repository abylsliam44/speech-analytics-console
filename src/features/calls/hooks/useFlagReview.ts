import { useCallback, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectTranscriptSettings } from '@/features/settings';
import type { CallDetail, ReviewStatus } from '@/shared/api/contracts';
import { toastRequested } from '@/shared/model/events';
import { getErrorMessage } from '@/shared/api/errors';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useReviewFlagMutation } from '../api/callsApi';
import { flagSelected, selectActiveFlagId } from '../model/reviewSlice';
import { nextPendingFlagId, orderFlags } from '../lib/transcript';

/**
 * Business logic of the review workflow, kept out of the components:
 * which flag is active, how decisions are sent, and where to go next.
 */
export function useFlagReview(call: CallDetail | undefined) {
  const dispatch = useAppDispatch();
  const activeFlagId = useAppSelector(selectActiveFlagId);
  const { autoAdvance } = useAppSelector(selectTranscriptSettings);
  const [mutate, state] = useReviewFlagMutation();

  const ordered = useMemo(() => (call ? orderFlags(call.flags, call.segments) : []), [call]);
  const activeFlag = ordered.find((f) => f.id === activeFlagId) ?? null;

  // when a call opens (or the active flag disappears), focus the first pending flag
  useEffect(() => {
    if (!call) return;
    if (!activeFlagId || !call.flags.some((f) => f.id === activeFlagId)) {
      dispatch(flagSelected(nextPendingFlagId(ordered, null) ?? ordered[0]?.id ?? null));
    }
  }, [call, activeFlagId, ordered, dispatch]);

  // leaving the page clears the selection
  useEffect(() => () => void dispatch(flagSelected(null)), [dispatch]);

  const select = useCallback((id: string | null) => dispatch(flagSelected(id)), [dispatch]);

  const decide = useCallback(
    async (status: Exclude<ReviewStatus, 'pending'>, correction?: string) => {
      if (!call || !activeFlag) return;
      const next = nextPendingFlagId(ordered, activeFlag.id);
      if (autoAdvance && next) dispatch(flagSelected(next));
      try {
        await mutate({ callId: call.id, flagId: activeFlag.id, status, correction }).unwrap();
      } catch (e) {
        dispatch(flagSelected(activeFlag.id));
        dispatch(toastRequested({ tone: 'error', message: `Decision not saved: ${getErrorMessage(e as FetchBaseQueryError)}` }));
      }
    },
    [call, activeFlag, ordered, autoAdvance, mutate, dispatch],
  );

  return { ordered, activeFlag, select, decide, isSaving: state.isLoading };
}
