import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { flagReviewed } from '@/shared/model/events';

/** Client-only UI state of the review workflow (server data lives in the RTK Query cache). */
export interface ReviewState {
  activeFlagId: string | null;
  reviewedThisSession: number;
  confirmedThisSession: number;
}

const initialState: ReviewState = { activeFlagId: null, reviewedThisSession: 0, confirmedThisSession: 0 };

const reviewSlice = createSlice({
  name: 'review',
  initialState,
  reducers: {
    flagSelected(state, action: PayloadAction<string | null>) {
      state.activeFlagId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(flagReviewed, (state, { payload }) => {
      state.reviewedThisSession += 1;
      if (payload.status === 'confirmed') state.confirmedThisSession += 1;
    });
  },
});

export const { flagSelected } = reviewSlice.actions;
export const reviewReducer = reviewSlice.reducer;

type WithReview = { review: ReviewState };
export const selectActiveFlagId = (s: WithReview) => s.review.activeFlagId;
/** Memoised: returns the same object until the counters change (no needless re-renders). */
export const selectSessionProgress = createSelector(
  [(s: WithReview) => s.review.reviewedThisSession, (s: WithReview) => s.review.confirmedThisSession],
  (reviewed, confirmed) => ({ reviewed, confirmed }),
);
