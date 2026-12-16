import { NotificationsContainer } from '@/features/notifications';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  return (
    <>
      <PageHeader title="Notifications" subtitle="Review alerts and system messages." />
      <NotificationsContainer />
    </>
  );
}
