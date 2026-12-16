import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOnClickOutside } from '@/shared/hooks';
import { Button, EmptyState, Spinner } from '@/shared/ui';
import type { AppNotification } from '@/shared/api/contracts';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationList } from './NotificationList';
import styles from './notifications.module.css';

/** Header widget: unread counter + dropdown with the latest notifications. */
export function NotificationBell() {
  const { data, isLoading, isError, unreadCount, markRead, markAllRead, refetch } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close, open);

  const handleOpen = (n: AppNotification) => {
    if (!n.read) markRead(n.id);
    close();
  };

  return (
    <div className={styles.bell} ref={ref}>
      <button
        className={styles.bellButton}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && <span className={styles.counter}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className={styles.panel} role="dialog" aria-label="Notifications">
          <div className={styles.panelHeader}>
            <strong>Notifications</strong>
            <Button variant="ghost" size="sm" onClick={() => markAllRead()} disabled={unreadCount === 0}>
              Mark all read
            </Button>
          </div>
          <div className={styles.panelBody}>
            {isLoading && (
              <div className={styles.center}>
                <Spinner />
              </div>
            )}
            {isError && !data && (
              <div className={styles.center}>
                <Button size="sm" variant="secondary" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            )}
            {data && data.length === 0 && <EmptyState title="You are all caught up" />}
            {data && data.length > 0 && <NotificationList items={data.slice(0, 6)} onOpen={handleOpen} compact />}
          </div>
          <Link to="/notifications" className={styles.panelFooter} onClick={close}>
            View all
          </Link>
        </div>
      )}
    </div>
  );
}
