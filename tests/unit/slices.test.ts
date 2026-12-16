import { describe, expect, it } from 'vitest';
import { authReducer } from '@/features/auth';
import { loggedOut } from '@/features/auth/model/authSlice';
import { settingsReducer, defaultSettings } from '@/features/settings';
import { mockApiChanged, transcriptSettingChanged } from '@/features/settings/model/settingsSlice';
import { toastsReducer, type ToastsState } from '@/features/notifications';
import { reviewReducer } from '@/features/calls';
import { flagReviewed, sessionExpired, toastRequested } from '@/shared/model/events';
import { TEST_USER } from '../renderApp';

const signedIn = { token: 't', user: TEST_USER, signOutReason: null };

describe('auth slice', () => {
  it('clears the session on logout', () => {
    expect(authReducer(signedIn, loggedOut())).toEqual({ token: null, user: null, signOutReason: null });
  });

  it('reacts to the shared sessionExpired event with a reason for the login screen', () => {
    const next = authReducer(signedIn, sessionExpired());
    expect(next.token).toBeNull();
    expect(next.signOutReason).toMatch(/expired/i);
  });
});

describe('settings slice', () => {
  it('clamps values to safe ranges (predictable state)', () => {
    let s = settingsReducer(defaultSettings, transcriptSettingChanged({ confidenceThreshold: 5 }));
    expect(s.transcript.confidenceThreshold).toBe(0.99);
    s = settingsReducer(s, mockApiChanged({ errorRate: -1, latencyMs: 99999 }));
    expect(s.mockApi).toEqual({ errorRate: 0, latencyMs: 5000 });
  });

  it('does not mutate the previous state', () => {
    const before = structuredClone(defaultSettings);
    settingsReducer(defaultSettings, transcriptSettingChanged({ highlightLanguages: false }));
    expect(defaultSettings).toEqual(before);
  });
});

describe('cross-feature events', () => {
  const event = flagReviewed({ callId: 'C-1', flagId: 'f', status: 'confirmed', impact: 'negation', remainingInCall: 0 });

  it('notifications feature turns a review event from the calls feature into a toast', () => {
    const state = toastsReducer({ items: [] }, event);
    expect(state.items).toHaveLength(1);
    expect(state.items[0]!.message).toBe('Error confirmed · call C-1 fully reviewed');
  });

  it('calls feature counts the same event in its session progress', () => {
    const state = reviewReducer(undefined, event);
    expect(state).toMatchObject({ reviewedThisSession: 1, confirmedThisSession: 1 });
  });

  it('keeps at most four toasts', () => {
    let state: ToastsState = { items: [] };
    for (let i = 0; i < 6; i++) state = toastsReducer(state, toastRequested({ tone: 'info', message: String(i) }));
    expect(state.items.map((t) => t.message)).toEqual(['2', '3', '4', '5']);
  });
});
