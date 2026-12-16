/** Public API of the settings feature. */
export {
  settingsReducer,
  loadPersistedSettings,
  selectTranscriptSettings,
  selectNotificationSettings,
  defaultSettings,
} from './model/settingsSlice';
export type { SettingsState, TranscriptSettings } from './model/settingsSlice';
export { registerSettingsListeners } from './model/listeners';
export { SettingsContainer } from './ui/SettingsContainer';
