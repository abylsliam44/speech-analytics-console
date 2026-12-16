import { isAnyOf, type ListenerEffectAPI, type ThunkDispatch, type UnknownAction, type TypedStartListening } from '@reduxjs/toolkit';
import { baseApi } from '@/shared/api/baseApi';
import { sessionExpired } from '@/shared/model/events';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';
import { authApi } from '../api/authApi';
import { loggedOut, type AuthState } from './authSlice';

type State = { auth: AuthState };
type StartListening = TypedStartListening<State, ThunkDispatch<State, unknown, UnknownAction>>;

/** Side effects of the auth feature: persistence and cache cleanup on sign-out. */
export function registerAuthListeners(startListening: StartListening) {
  startListening({
    matcher: isAnyOf(
      authApi.endpoints.login.matchFulfilled,
      authApi.endpoints.updateProfile.matchFulfilled,
      authApi.endpoints.getMe.matchFulfilled,
    ),
    effect: (_action, api) => persist(api),
  });

  startListening({
    matcher: isAnyOf(loggedOut, sessionExpired),
    effect: (_action, api) => {
      storage.remove(STORAGE_KEYS.session);
      // never show the previous user's cached data to the next one
      api.dispatch(baseApi.util.resetApiState());
    },
  });
}

function persist(api: ListenerEffectAPI<State, ThunkDispatch<State, unknown, UnknownAction>>) {
  const { token, user } = api.getState().auth;
  storage.set(STORAGE_KEYS.session, { token, user });
}
