import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOnClickOutside } from '@/shared/hooks';
import { useAuth } from '../hooks/useAuth';
import styles from './auth.module.css';

const ROLE_LABEL = { analyst: 'Analyst', supervisor: 'Supervisor', annotator: 'Annotator' } as const;

/** Header widget exported to the app shell. */
export function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close, open);

  if (!user) return null;
  return (
    <div className={styles.userMenu} ref={ref}>
      <button className={styles.userButton} onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <span className={styles.avatar}>{user.initials}</span>
        <span className={styles.userText}>
          <span className={styles.userName}>{user.name}</span>
          <span className={styles.userRole}>{ROLE_LABEL[user.role]}</span>
        </span>
      </button>
      {open && (
        <div className={styles.dropdown} role="menu">
          <Link to="/profile" role="menuitem" onClick={close}>
            Profile
          </Link>
          <Link to="/settings" role="menuitem" onClick={close}>
            Settings
          </Link>
          <button role="menuitem" onClick={logout}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
