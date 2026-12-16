import { useMemo } from 'react';
import { useAppSelector } from '@/app/store/hooks';
import { selectNotificationSettings } from '@/features/settings';
import { useGetNotificationsQuery, useMarkAllReadMutation, useMarkReadMutation } from '../api/notificationsApi';

/**
 * Shared by the header bell and the notifications page. Both mount the same RTK Query
 * subscription, so there is one request and one cache entry for both widgets.
 */
export function useNotifications() {
  const { pollIntervalSec } = useAppSelector(selectNotificationSettings);
  const query = useGetNotificationsQuery(undefined, {
    pollingInterval: pollIntervalSec * 1000,
    skipPollingIfUnfocused: true,
  });
  const [markRead] = useMarkReadMutation();
  const [markAllRead, markAllState] = useMarkAllReadMutation();
  const unreadCount = useMemo(() => query.data?.filter((n) => !n.read).length ?? 0, [query.data]);
  return { ...query, unreadCount, markRead, markAllRead, isMarkingAll: markAllState.isLoading };
}
