import clsx from 'clsx';
import { Card } from '@/shared/ui';
import type { AnalyticsImpact } from '@/shared/api/contracts';
import { SENTIMENT_LABELS, TOPIC_LABELS } from '@/shared/lib/format';
import styles from './calls.module.css';

/** Presenter: shows how recognition errors changed the downstream analytics of the call. */
export function AnalyticsImpactCard({ impact }: { impact: AnalyticsImpact }) {
  const rows = [
    { label: 'Topic', asr: TOPIC_LABELS[impact.topicAsr], fixed: TOPIC_LABELS[impact.topicCorrected] },
    { label: 'Sentiment', asr: SENTIMENT_LABELS[impact.sentimentAsr], fixed: SENTIMENT_LABELS[impact.sentimentCorrected] },
  ];
  return (
    <Card title="Impact on analytics">
      <table className={styles.impact}>
        <thead>
          <tr>
            <th />
            <th>From raw ASR</th>
            <th>After review</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const changed = r.asr !== r.fixed;
            return (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td className={clsx(changed && styles.impactOld)}>{r.asr}</td>
                <td className={clsx(changed && styles.impactNew)}>{r.fixed}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={styles.muted}>Confirmed corrections are sent back to the analytics pipeline and the call is re-scored.</p>
    </Card>
  );
}
