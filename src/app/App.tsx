import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers/AppProviders';
import { routes } from './router/routes';

const router = createBrowserRouter(routes, {
  future: { v7_relativeSplatPath: true },
});

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </AppProviders>
  );
}
