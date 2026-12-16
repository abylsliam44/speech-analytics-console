import clsx from 'clsx';
import { Link } from 'react-router-dom';
import type { AppNotification } from '@/shared/api/contracts';
import { formatRelative } from '@/shared/lib/format';
import styles from './notifications.module.css';

const KIND_ICON: Record<AppNotification['kind'], string> = { high_risk: '!', review_done: '✓', system: 'i' };

/** Presenter: a list of notifications. */
export function NotificationList({ items, onOpen, compact }: {
  items: AppNotification[];
  onOpen: (n: AppNotification) => void;
  compact?: boolean;
}) {
  return (
    <ul className={clsx(styles.list, compact && styles.compact)}>
      {items.map((n) => {
        const body = (
          <>
            <span className={clsx(styles.icon, styles[n.kind])} aria-hidden>
              {KIND_ICON[n.kind]}
            </span>
            <span className={styles.text}>
              <span className={styles.itemTitle}>{n.title}</span>
              <span className={styles.message}>{n.message}</span>
              <span className={styles.time}>{formatRelative(n.createdAt)}</span>
            </span>
            {!n.read && <span className={styles.dot} aria-label="unread" />}
          </>
        );
        return (
          <li key={n.id} className={clsx(styles.item, !n.read && styles.unread)}>
            {n.link ? (
              <Link to={n.link} className={styles.row} onClick={() => onOpen(n)}>
                {body}
              </Link>
            ) : (
              <button type="button" className={styles.row} onClick={() => onOpen(n)}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
