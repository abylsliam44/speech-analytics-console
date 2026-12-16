import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/shared/ui/ui.css';
import { env } from '@/shared/config/env';
import { App } from '@/app/App';

async function enableMocking() {
  if (!env.useMockApi) return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
