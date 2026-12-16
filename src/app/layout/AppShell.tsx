import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { NotificationBell, ToastViewport } from '@/features/notifications';
import { UserMenu } from '@/features/auth';
import { Spinner } from '@/shared/ui';
import styles from './AppShell.module.css';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z' },
  { to: '/calls', label: 'Calls', icon: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2' },
  { to: '/notifications', label: 'Notifications', icon: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0' },
  { to: '/settings', label: 'Settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z' },
];

/**
 * Layout of the authenticated area. It composes header widgets exported by features
 * (bell, user menu, toasts); the features themselves know nothing about the layout.
 */
export function AppShell() {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.logo} aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
          <span>
            <strong>Speech Analytics</strong>
            <small>ASR quality review</small>
          </span>
        </div>
        <nav className={styles.nav} aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => (isActive ? styles.active : undefined)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={item.icon} />
              </svg>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.sidebarFoot}>
          <span className={styles.langDot} data-lang="kk" /> Kazakh
          <span className={styles.langDot} data-lang="ru" /> Russian
          <p>Demo build · synthetic data</p>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <span className={styles.env}>Retail Bank · Contact Centre</span>
          <div className={styles.topbarRight}>
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main className={styles.content}>
          <Suspense
            fallback={
              <div className={styles.pageLoading}>
                <Spinner size={28} />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      <ToastViewport />
    </div>
  );
}
