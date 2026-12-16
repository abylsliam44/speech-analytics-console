import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import { makeStore } from '@/app/store/store';
import { defaultSettings } from '@/features/settings';
import type { User } from '@/shared/api/contracts';

export const TEST_USER: User = {
  id: 'u1',
  name: 'Aliya Nurlanovna',
  email: 'analyst@example.com',
  role: 'analyst',
  team: 'Speech Analytics',
  initials: 'AN',
};

/** Renders the real application (routes, store, features) at a given URL. */
export function renderApp(url: string, { authenticated = true } = {}) {
  const store = makeStore({
    auth: authenticated
      ? { token: 'mock-token.u1', user: TEST_USER, signOutReason: null }
      : { token: null, user: null, signOutReason: null },
    settings: { ...defaultSettings, mockApi: { latencyMs: 0, errorRate: 0 } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [url], future: { v7_relativeSplatPath: true } });
  const utils = render(
    <AppProviders store={store}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </AppProviders>,
  );
  return { ...utils, store, router };
}
