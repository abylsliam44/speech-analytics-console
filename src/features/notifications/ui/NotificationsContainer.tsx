import { Button, Card, EmptyState, QueryState } from '@/shared/ui';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationList } from './NotificationList';

export function NotificationsContainer() {
  const { data, isLoading, isFetching, error, refetch, unreadCount, markRead, markAllRead, isMarkingAll } = useNotifications();
  return (
    <Card
      padded={false}
      title={`Inbox${unreadCount ? ` · ${unreadCount} unread` : ''}`}
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={() => refetch()} loading={isFetching && !isLoading}>
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={() => markAllRead()} disabled={!unreadCount} loading={isMarkingAll}>
            Mark all read
          </Button>
        </>
      }
    >
      <QueryState
        data={data}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No notifications" text="New review alerts will appear here." />}
      >
        {(items) => <NotificationList items={items} onOpen={(n) => !n.read && markRead(n.id)} />}
      </QueryState>
    </Card>
  );
}
