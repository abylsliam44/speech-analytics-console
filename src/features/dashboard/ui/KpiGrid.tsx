import clsx from 'clsx';
import type { Kpi } from '../lib/kpi';
import styles from './dashboard.module.css';

/** Presenter: headline numbers. */
export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className={styles.kpis}>
      {items.map((k) => (
        <div key={k.id} className={clsx(styles.kpi, k.tone && styles[`kpi_${k.tone}`])}>
          <span className={styles.kpiLabel}>{k.label}</span>
          <span className={styles.kpiValue}>{k.value}</span>
          <span className={styles.kpiHint}>{k.hint}</span>
        </div>
      ))}
    </div>
  );
}
