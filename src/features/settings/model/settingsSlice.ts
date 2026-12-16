import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';
import { DEFAULT_MOCK_CONFIG, type MockApiConfig } from '@/shared/config/mockApi';

export interface TranscriptSettings {
  /** words below this ASR confidence are underlined as uncertain */
  confidenceThreshold: number;
  highlightLanguages: boolean;
  showLowConfidence: boolean;
  /** after a decision, jump to the next pending flag in the call */
  autoAdvance: boolean;
}

export interface SettingsState {
  transcript: TranscriptSettings;
  notifications: { toastsEnabled: boolean; pollIntervalSec: number };
  mockApi: MockApiConfig;
}

export const defaultSettings: SettingsState = {
  transcript: { confidenceThreshold: 0.75, highlightLanguages: true, showLowConfidence: true, autoAdvance: true },
  notifications: { toastsEnabled: true, pollIntervalSec: 30 },
  mockApi: DEFAULT_MOCK_CONFIG,
};

export function loadPersistedSettings(): SettingsState {
  const saved = storage.get<Partial<SettingsState>>(STORAGE_KEYS.settings, {});
  return {
    transcript: { ...defaultSettings.transcript, ...saved.transcript },
    notifications: { ...defaultSettings.notifications, ...saved.notifications },
    mockApi: storage.get(STORAGE_KEYS.mockApi, DEFAULT_MOCK_CONFIG),
  };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const settingsSlice = createSlice({
  name: 'settings',
  initialState: defaultSettings,
  reducers: {
    transcriptSettingChanged(state, action: PayloadAction<Partial<TranscriptSettings>>) {
      Object.assign(state.transcript, action.payload);
      state.transcript.confidenceThreshold = clamp(state.transcript.confidenceThreshold, 0.3, 0.99);
    },
    notificationSettingChanged(state, action: PayloadAction<Partial<SettingsState['notifications']>>) {
      Object.assign(state.notifications, action.payload);
      state.notifications.pollIntervalSec = clamp(state.notifications.pollIntervalSec, 5, 300);
    },
    mockApiChanged(state, action: PayloadAction<Partial<MockApiConfig>>) {
      Object.assign(state.mockApi, action.payload);
      state.mockApi.errorRate = clamp(state.mockApi.errorRate, 0, 1);
      state.mockApi.latencyMs = clamp(state.mockApi.latencyMs, 0, 5000);
    },
    settingsReset: () => defaultSettings,
  },
});

export const { transcriptSettingChanged, notificationSettingChanged, mockApiChanged, settingsReset } = settingsSlice.actions;
export const settingsReducer = settingsSlice.reducer;

type WithSettings = { settings: SettingsState };
export const selectTranscriptSettings = (s: WithSettings) => s.settings.transcript;
export const selectNotificationSettings = (s: WithSettings) => s.settings.notifications;
export const selectMockApiConfig = (s: WithSettings) => s.settings.mockApi;
