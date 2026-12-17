import { Badge, Card } from '@/shared/ui';
import type { CallAudioMeta, CallMetrics } from '@/shared/api/contracts';
import { formatPercent } from '@/shared/lib/format';
import styles from './calls.module.css';

export interface CallMetricsCardProps {
  metrics: CallMetrics;
  audio: CallAudioMeta;
  avgConfidence: number;
  codeSwitches: number;
  wordCount: number;
}

function snrQuality(snrDb: number): { label: string; tone: 'success' | 'warning' | 'danger' } {
  if (snrDb >= 20) return { label: 'Clean', tone: 'success' };
  if (snrDb >= 16) return { label: 'Fair', tone: 'warning' };
  return { label: 'Noisy', tone: 'danger' };
}

/** Presenter: acoustic, speech-rate, talk-ratio, and ASR quality metrics for a call. */
export function CallMetricsCard({ metrics, audio, avgConfidence, codeSwitches, wordCount }: CallMetricsCardProps) {
  const snr = snrQuality(audio.snrDb);
  const opPct = Math.round(metrics.operatorTalkShare * 100);
  const clPct = Math.round(metrics.clientTalkShare * 100);
  const silPct = Math.max(0, 100 - opPct - clPct);

  return (
    <Card
      title="Call & speech metrics"
      actions={<Badge tone={snr.tone}>SNR {audio.snrDb} dB · {snr.label}</Badge>}
    >
      <div className={styles.talkRatioBlock}>
        <div className={styles.talkRatioHeader}>
          <span className={styles.metricLabel}>Talk-to-listen ratio</span>
          <span className={styles.muted}>
            Operator {opPct}% · Client {clPct}% · Silence {silPct}%
          </span>
        </div>
        <div className={styles.talkBar} role="img" aria-label={`Operator ${opPct}%, Client ${clPct}%, Silence ${silPct}%`}>
          <span className={styles.talkOp} style={{ width: `${opPct}%` }} />
          <span className={styles.talkCl} style={{ width: `${clPct}%` }} />
          <span className={styles.talkSil} style={{ width: `${silPct}%` }} />
        </div>
      </div>

      <dl className={styles.metricsGrid}>
        <div className={styles.metricTile}>
          <dt>Est. WER</dt>
          <dd className={metrics.estimatedWer >= 0.15 ? styles.metricWarn : undefined}>
            {formatPercent(metrics.estimatedWer, 1)}
          </dd>
          <span className={styles.metricSub}>{metrics.meaningErrorDensity} flags / 100 words</span>
        </div>

        <div className={styles.metricTile}>
          <dt>Speech rate</dt>
          <dd>{metrics.speechRateWpm} wpm</dd>
          <span className={styles.metricSub}>
            Client {metrics.clientWpm} · Op. {metrics.operatorWpm}
          </span>
        </div>

        <div className={styles.metricTile}>
          <dt>ASR confidence</dt>
          <dd>{formatPercent(avgConfidence)}</dd>
          <span className={styles.metricSub}>
            Min {formatPercent(metrics.minConfidence)} · {metrics.lowConfidenceWords} low
          </span>
        </div>

        <div className={styles.metricTile}>
          <dt>Code-switching</dt>
          <dd>{metrics.codeSwitchRatePerMin}/min</dd>
          <span className={styles.metricSub}>
            {codeSwitches} switches · {wordCount} words
          </span>
        </div>

        <div className={styles.metricTile}>
          <dt>Interruptions</dt>
          <dd>{metrics.interruptions}</dd>
          <span className={styles.metricSub}>{metrics.interruptions === 0 ? 'Smooth turn-taking' : 'Barge-ins detected'}</span>
        </div>

        <div className={styles.metricTile}>
          <dt>Routing</dt>
          <dd className={styles.metricText}>{metrics.queue}</dd>
          <span className={styles.metricSub}>{metrics.clientPhone}</span>
        </div>
      </dl>
    </Card>
  );
}
