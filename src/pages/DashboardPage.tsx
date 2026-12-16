import { DashboardContainer } from '@/features/dashboard';
import { useAuth } from '@/features/auth';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title="ASR quality dashboard"
        subtitle={`Welcome back${user ? `, ${user.name.split(' ')[0]}` : ''}. Recognition errors that change the meaning of Kazakh-Russian calls.`}
      />
      <DashboardContainer />
    </>
  );
}
