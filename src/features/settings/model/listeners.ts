import { isAnyOf, type ThunkDispatch, type TypedStartListening, type UnknownAction } from '@reduxjs/toolkit';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';
import {
  mockApiChanged,
  notificationSettingChanged,
  settingsReset,
  transcriptSettingChanged,
  type SettingsState,
} from './settingsSlice';

type State = { settings: SettingsState };
type StartListening = TypedStartListening<State, ThunkDispatch<State, unknown, UnknownAction>>;

/** Persists settings after every change (debounced to avoid writing on each slider tick). */
export function registerSettingsListeners(startListening: StartListening) {
  startListening({
    matcher: isAnyOf(transcriptSettingChanged, notificationSettingChanged, mockApiChanged, settingsReset),
    effect: async (_action, api) => {
      api.cancelActiveListeners();
      await api.delay(250);
      const { transcript, notifications, mockApi } = api.getState().settings;
      storage.set(STORAGE_KEYS.settings, { transcript, notifications });
      // the mock server reads this key on every request
      storage.set(STORAGE_KEYS.mockApi, mockApi);
    },
  });
}
