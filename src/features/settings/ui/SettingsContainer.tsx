import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { mockApiChanged, notificationSettingChanged, settingsReset, transcriptSettingChanged } from '../model/settingsSlice';
import { SettingsView } from './SettingsView';

export function SettingsContainer() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((s) => s.settings);
  return (
    <SettingsView
      settings={settings}
      onTranscriptChange={(p) => dispatch(transcriptSettingChanged(p))}
      onNotificationsChange={(p) => dispatch(notificationSettingChanged(p))}
      onMockApiChange={(p) => dispatch(mockApiChanged(p))}
      onReset={() => dispatch(settingsReset())}
    />
  );
}
