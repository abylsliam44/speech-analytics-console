import { Button, Card, Toggle } from '@/shared/ui';
import { env } from '@/shared/config/env';
import type { SettingsState, TranscriptSettings } from '../model/settingsSlice';
import styles from './settings.module.css';

export interface SettingsViewProps {
  settings: SettingsState;
  onTranscriptChange: (patch: Partial<TranscriptSettings>) => void;
  onNotificationsChange: (patch: Partial<SettingsState['notifications']>) => void;
  onMockApiChange: (patch: Partial<SettingsState['mockApi']>) => void;
  onReset: () => void;
}

/** Presenter for the settings screen. */
export function SettingsView({ settings, onTranscriptChange, onNotificationsChange, onMockApiChange, onReset }: SettingsViewProps) {
  const { transcript, notifications, mockApi } = settings;
  return (
    <div className={styles.grid}>
      <Card title="Transcript review">
        <div className={styles.slider}>
          <label htmlFor="threshold">
            <span className={styles.label}>Low-confidence threshold</span>
            <span className={styles.desc}>Words with ASR confidence below this value are underlined.</span>
          </label>
          <div className={styles.sliderRow}>
            <input
              id="threshold"
              type="range"
              min={0.5}
              max={0.95}
              step={0.05}
              value={transcript.confidenceThreshold}
              onChange={(e) => onTranscriptChange({ confidenceThreshold: Number(e.target.value) })}
            />
            <output className={styles.value}>{Math.round(transcript.confidenceThreshold * 100)}%</output>
          </div>
        </div>
        <Toggle
          label="Highlight languages"
          description="Colour Kazakh and Russian words differently to see code-switching."
          checked={transcript.highlightLanguages}
          onChange={(v) => onTranscriptChange({ highlightLanguages: v })}
        />
        <Toggle
          label="Show low-confidence words"
          description="Underline uncertain words even when no meaning error is flagged."
          checked={transcript.showLowConfidence}
          onChange={(v) => onTranscriptChange({ showLowConfidence: v })}
        />
        <Toggle
          label="Auto-advance after decision"
          description="Jump to the next pending flag after you confirm or reject one."
          checked={transcript.autoAdvance}
          onChange={(v) => onTranscriptChange({ autoAdvance: v })}
        />
      </Card>

      <Card title="Notifications">
        <Toggle
          label="Pop-up toasts"
          description="Show a short message after review actions and system events."
          checked={notifications.toastsEnabled}
          onChange={(v) => onNotificationsChange({ toastsEnabled: v })}
        />
        <div className={styles.slider}>
          <label htmlFor="poll">
            <span className={styles.label}>Check for new notifications every</span>
          </label>
          <select
            id="poll"
            className="ui-input"
            value={notifications.pollIntervalSec}
            onChange={(e) => onNotificationsChange({ pollIntervalSec: Number(e.target.value) })}
          >
            {[10, 30, 60, 120].map((s) => (
              <option key={s} value={s}>
                {s} seconds
              </option>
            ))}
          </select>
        </div>
      </Card>

      {env.useMockApi && (
        <Card title="Developer · Mock API" className={styles.dev}>
          <p className={styles.desc}>
            The app runs against a mock REST API (Mock Service Worker). Use these controls to demonstrate loading and error
            handling.
          </p>
          <div className={styles.slider}>
            <label htmlFor="latency">
              <span className={styles.label}>Network latency</span>
            </label>
            <div className={styles.sliderRow}>
              <input id="latency" type="range" min={0} max={3000} step={100} value={mockApi.latencyMs} onChange={(e) => onMockApiChange({ latencyMs: Number(e.target.value) })} />
              <output className={styles.value}>{mockApi.latencyMs} ms</output>
            </div>
          </div>
          <div className={styles.slider}>
            <label htmlFor="errors">
              <span className={styles.label}>Failure rate</span>
              <span className={styles.desc}>Share of requests that return HTTP 503.</span>
            </label>
            <div className={styles.sliderRow}>
              <input id="errors" type="range" min={0} max={1} step={0.1} value={mockApi.errorRate} onChange={(e) => onMockApiChange({ errorRate: Number(e.target.value) })} />
              <output className={styles.value}>{Math.round(mockApi.errorRate * 100)}%</output>
            </div>
          </div>
        </Card>
      )}

      <div>
        <Button variant="secondary" onClick={onReset}>
          Reset to defaults
        </Button>
      </div>
    </div>
  );
}
