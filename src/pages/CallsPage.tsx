import { CallsListContainer } from '@/features/calls';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks';

export default function CallsPage() {
  useDocumentTitle('Calls');
  return (
    <>
      <PageHeader title="Calls" subtitle="Transcribed contact-centre calls with detector flags for meaning-changing recognition errors." />
      <CallsListContainer />
    </>
  );
}
