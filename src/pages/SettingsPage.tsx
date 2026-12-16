import { SettingsContainer } from '@/features/settings';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks';

export default function SettingsPage() {
  useDocumentTitle('Settings');
  return (
    <>
      <PageHeader title="Settings" subtitle="Preferences are saved in this browser." />
      <SettingsContainer />
    </>
  );
}
