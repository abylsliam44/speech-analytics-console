import { useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { makeStore, type AppStore } from '../store/store';

/** All global providers in one place. Accepts a store for tests. */
export function AppProviders({ children, store }: { children: ReactNode; store?: AppStore }) {
  const [appStore] = useState(() => store ?? makeStore());
  return <Provider store={appStore}>{children}</Provider>;
}
