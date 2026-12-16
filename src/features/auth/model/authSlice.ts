import { createSlice } from '@reduxjs/toolkit';
import type { User } from '@/shared/api/contracts';
import { sessionExpired } from '@/shared/model/events';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';
import { authApi } from '../api/authApi';

export interface AuthState {
  token: string | null;
  user: User | null;
  /** why the user was signed out, shown on the login screen */
  signOutReason: string | null;
}

export const initialAuthState: AuthState = { token: null, user: null, signOutReason: null };

export function loadPersistedSession(): AuthState {
  const saved = storage.get<Partial<AuthState>>(STORAGE_KEYS.session, {});
  return { ...initialAuthState, token: saved.token ?? null, user: saved.user ?? null };
}

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    loggedOut: () => initialAuthState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(sessionExpired, () => ({ ...initialAuthState, signOutReason: 'Your session has expired. Please sign in again.' }))
      .addMatcher(authApi.endpoints.login.matchFulfilled, (_state, { payload }) => ({
        token: payload.token,
        user: payload.user,
        signOutReason: null,
      }))
      .addMatcher(authApi.endpoints.getMe.matchFulfilled, (state, { payload }) => {
        state.user = payload;
      })
      .addMatcher(authApi.endpoints.updateProfile.matchFulfilled, (state, { payload }) => {
        state.user = payload;
      });
  },
});

export const { loggedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;

/* Selectors declare the minimal state shape they need instead of importing RootState. */
type WithAuth = { auth: AuthState };
export const selectToken = (s: WithAuth) => s.auth.token;
export const selectCurrentUser = (s: WithAuth) => s.auth.user;
export const selectIsAuthenticated = (s: WithAuth) => Boolean(s.auth.token);
export const selectSignOutReason = (s: WithAuth) => s.auth.signOutReason;
