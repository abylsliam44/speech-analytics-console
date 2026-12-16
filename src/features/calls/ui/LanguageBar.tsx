import { formatPercent } from '@/shared/lib/format';
import styles from './calls.module.css';

/** Presenter: Kazakh vs Russian share in a call. */
export function LanguageBar({ kkShare, showLabel = true }: { kkShare: number; showLabel?: boolean }) {
  return (
    <div className={styles.langBar} title={`Kazakh ${formatPercent(kkShare)} · Russian ${formatPercent(1 - kkShare)}`}>
      <div className={styles.langTrack}>
        <span className={styles.langKk} style={{ width: formatPercent(kkShare) }} />
      </div>
      {showLabel && <span className={styles.langLabel}>{formatPercent(kkShare)} kk</span>}
    </div>
  );
}
