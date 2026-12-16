import clsx from 'clsx';
import { Card } from '@/shared/ui';
import type { MeaningErrorFlag } from '@/shared/api/contracts';
import { IMPACT_LABELS } from '@/shared/lib/format';
import styles from './calls.module.css';

/** Presenter: compact list of all flags of a call. */
export function FlagsList({ flags, activeId, onSelect }: { flags: MeaningErrorFlag[]; activeId: string | null; onSelect: (id: string) => void }) {
  if (flags.length === 0) return null;
  return (
    <Card title="All flags" padded={false}>
      <ul className={styles.flagList}>
        {flags.map((f) => (
          <li key={f.id}>
            <button className={clsx(styles.flagItem, f.id === activeId && styles.flagItemActive)} onClick={() => onSelect(f.id)}>
              <span className={clsx(styles.statusDot, styles[`dot_${f.status}`])} aria-label={f.status} />
              <span className={styles.flagText}>
                <span>
                  <s className={styles.muted}>{f.hypothesis}</s> → <strong>{f.correction ?? f.suggestion}</strong>
                </span>
                <span className={styles.muted}>{IMPACT_LABELS[f.impact]}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
