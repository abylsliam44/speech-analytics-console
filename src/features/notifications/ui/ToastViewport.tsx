import { useEffect } from 'react';
import clsx from 'clsx';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectNotificationSettings } from '@/features/settings';
import { selectToasts, toastDismissed, type Toast } from '../model/toastsSlice';
import styles from './notifications.module.css';

export function ToastViewport() {
  const toasts = useAppSelector(selectToasts);
  const { toastsEnabled } = useAppSelector(selectNotificationSettings);
  if (!toastsEnabled) return null;
  return (
    <div className={styles.toasts} aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const id = setTimeout(() => dispatch(toastDismissed(toast.id)), 4000);
    return () => clearTimeout(id);
  }, [dispatch, toast.id]);
  return (
    <div className={clsx(styles.toast, styles[`toast_${toast.tone}`])} role="status">
      <span>{toast.message}</span>
      <button onClick={() => dispatch(toastDismissed(toast.id))} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
