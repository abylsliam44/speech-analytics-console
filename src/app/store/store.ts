import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { registerTokenProvider } from '@/shared/api/authToken';
import { authReducer, loadPersistedSession, registerAuthListeners, selectToken } from '@/features/auth';
import { settingsReducer, loadPersistedSettings, registerSettingsListeners } from '@/features/settings';
import { toastsReducer } from '@/features/notifications';
import { reviewReducer } from '@/features/calls';

/**
 * Composition root of the application state.
 * Each feature contributes its reducer and its side-effect listeners; the app layer is
 * the only place that knows about all features at once.
 */
const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  auth: authReducer,
  settings: settingsReducer,
  toasts: toastsReducer,
  review: reviewReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  const listener = createListenerMiddleware();

  const store = configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState ?? {
      auth: loadPersistedSession(),
      settings: loadPersistedSettings(),
    },
    middleware: (getDefault) => getDefault().prepend(listener.middleware).concat(baseApi.middleware),
  });

  const startListening = listener.startListening.withTypes<RootState>();
  registerAuthListeners(startListening);
  registerSettingsListeners(startListening);

  // Dependency injection of the token into the shared HTTP client.
  registerTokenProvider(() => selectToken(store.getState()));
  setupListeners(store.dispatch);

  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
