import { createAction } from '@reduxjs/toolkit';
import type { ErrorImpact, ReviewStatus } from '@/shared/api/contracts';

/**
 * Cross-feature domain events.
 *
 * Features never import each other's slices. When one feature needs to react to
 * something that happened in another, the producer dispatches an event declared here
 * and the consumer handles it in its own reducer / listener. This keeps the feature
 * dependency graph acyclic and lets features be developed independently.
 */

export const flagReviewed = createAction<{
  callId: string;
  flagId: string;
  status: Exclude<ReviewStatus, 'pending'>;
  impact: ErrorImpact;
  remainingInCall: number;
}>('events/flagReviewed');

export const sessionExpired = createAction('events/sessionExpired');

export const toastRequested = createAction<{
  tone: 'info' | 'success' | 'error';
  message: string;
}>('events/toastRequested');
