import { useState, type FormEvent } from 'react';
import { Button, Input } from '@/shared/ui';
import styles from './auth.module.css';

export interface LoginFormProps {
  onSubmit: (email: string, password: string) => void;
  isSubmitting: boolean;
  error?: string | null;
  notice?: string | null;
}

/** Presenter: renders the form and reports user intent. No store, no API. */
export function LoginForm({ onSubmit, isSubmitting, error, notice }: LoginFormProps) {
  const [email, setEmail] = useState('analyst@example.com');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(email, password);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden>
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </span>
        <div>
          <h1 className={styles.title}>Speech Analytics Console</h1>
          <p className={styles.subtitle}>Contact centre · ASR quality review</p>
        </div>
      </div>

      {notice && <p className={styles.notice}>{notice}</p>}

      <Input label="Work email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <Button type="submit" loading={isSubmitting} disabled={!email || !password}>
        Sign in
      </Button>

      <p className={styles.hint}>
        Demo accounts: <code>analyst@example.com</code> or <code>supervisor@example.com</code>, password <code>demo</code>
      </p>
    </form>
  );
}
