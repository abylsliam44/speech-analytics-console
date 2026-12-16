import { ProfileContainer } from '@/features/auth';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks';

export default function ProfilePage() {
  useDocumentTitle('Profile');
  return (
    <>
      <PageHeader title="Profile" />
      <ProfileContainer />
    </>
  );
}
