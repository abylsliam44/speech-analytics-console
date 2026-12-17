import { Badge } from '@/shared/ui';
import type { CallSummary } from '@/shared/api/contracts';
import { formatDateTime, formatDuration, formatPercent, RISK_LABELS, SENTIMENT_LABELS, TOPIC_LABELS } from '@/shared/lib/format';
import { RISK_TONE } from '../lib/transcript';
import { LanguageBar } from './LanguageBar';
import styles from './calls.module.css';

const SENTIMENT_TONE = { positive: 'success', neutral: 'neutral', negative: 'danger' } as const;

/** Presenter: the calls table. Navigation is delegated to the container via onOpen. */
export function CallsTable({ items, onOpen }: { items: CallSummary[]; onOpen: (id: string) => void }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Call</th>
            <th>Operator</th>
            <th>Topic (analytics)</th>
            <th>Sentiment</th>
            <th>Language mix</th>
            <th className={styles.num}>ASR conf.</th>
            <th className={styles.num}>Flags</th>
            <th>Risk</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr
              key={c.id}
              onClick={() => onOpen(c.id)}
              onKeyDown={(e) => e.key === 'Enter' && onOpen(c.id)}
              tabIndex={0}
              className={styles.rowLink}
              aria-label={`Open call ${c.id}`}
            >
              <td>
                <div className={styles.callIdRow}>
                  <span className={styles.callId}>{c.id}</span>
                  <span className={styles.audioPill} title="Audio recording, transcript & metrics available">
                    ▶ Audio
                  </span>
                </div>
                <div className={styles.muted}>
                  {formatDateTime(c.startedAt)} · {formatDuration(c.durationSec)} · {c.channel}
                </div>
              </td>
              <td>{c.operatorName}</td>
              <td>{TOPIC_LABELS[c.topic]}</td>
              <td>
                <Badge tone={SENTIMENT_TONE[c.sentiment]}>{SENTIMENT_LABELS[c.sentiment]}</Badge>
              </td>
              <td>
                <LanguageBar kkShare={c.kkShare} />
              </td>
              <td className={styles.num}>{formatPercent(c.avgConfidence)}</td>
              <td className={styles.num}>
                {c.flagsTotal === 0 ? (
                  <span className={styles.muted}>—</span>
                ) : (
                  <span title={`${c.flagsPending} pending, ${c.flagsConfirmed} confirmed`}>
                    <strong>{c.flagsPending}</strong>
                    <span className={styles.muted}> / {c.flagsTotal}</span>
                  </span>
                )}
              </td>
              <td>
                <Badge tone={RISK_TONE[c.riskLevel]}>{RISK_LABELS[c.riskLevel]}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
