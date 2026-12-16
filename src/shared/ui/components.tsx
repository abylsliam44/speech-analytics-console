import clsx from 'clsx';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import './ui.css';

/* ---------- Button ---------- */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: ReactNode;
}
export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={clsx('ui-btn', `ui-btn--${variant}`, `ui-btn--${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={14} /> : icon}
      {children && <span>{children}</span>}
    </button>
  );
}

/* ---------- Card ---------- */
export function Card({ title, actions, children, className, padded = true }: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={clsx('ui-card', className)}>
      {(title || actions) && (
        <header className="ui-card__header">
          {title && <h2 className="ui-card__title">{title}</h2>}
          {actions && <div className="ui-card__actions">{actions}</div>}
        </header>
      )}
      <div className={clsx(padded && 'ui-card__body')}>{children}</div>
    </section>
  );
}

/* ---------- Badge ---------- */
export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'kk' | 'ru';
export function Badge({ tone = 'neutral', children, title }: { tone?: BadgeTone; children: ReactNode; title?: string }) {
  return (
    <span className={clsx('ui-badge', `ui-badge--${tone}`)} title={title}>
      {children}
    </span>
  );
}

/* ---------- Spinner / Skeleton ---------- */
export function Spinner({ size = 20, label }: { size?: number; label?: string }) {
  return (
    <span className="ui-spinner" role="status" aria-label={label ?? 'Loading'} style={{ width: size, height: size }} />
  );
}

export function Skeleton({ height = 16, width = '100%', count = 1 }: { height?: number; width?: number | string; count?: number }) {
  return (
    <div className="ui-skeleton-group" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="ui-skeleton" style={{ height, width }} />
      ))}
    </div>
  );
}

/* ---------- States ---------- */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="ui-state ui-state--error" role="alert">
      <div className="ui-state__icon">!</div>
      <p className="ui-state__title">Could not load data</p>
      <p className="ui-state__text">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="ui-state">
      <div className="ui-state__icon ui-state__icon--muted">∅</div>
      <p className="ui-state__title">{title}</p>
      {text && <p className="ui-state__text">{text}</p>}
      {action}
    </div>
  );
}

/* ---------- Form controls ---------- */
export function Input({ label, className, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const inputId = id ?? (label ? `in-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);
  return (
    <label className={clsx('ui-field', className)} htmlFor={inputId}>
      {label && <span className="ui-field__label">{label}</span>}
      <input id={inputId} className="ui-input" {...rest} />
    </label>
  );
}

export function Select({ label, options, className, id, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  options: { value: string; label: string }[];
}) {
  const selectId = id ?? (label ? `sel-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);
  return (
    <label className={clsx('ui-field', className)} htmlFor={selectId}>
      {label && <span className="ui-field__label">{label}</span>}
      <select id={selectId} className="ui-input" {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({ label, checked, onChange, description }: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  description?: string;
}) {
  return (
    <label className="ui-toggle">
      <span>
        <span className="ui-toggle__label">{label}</span>
        {description && <span className="ui-toggle__desc">{description}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ui-toggle__track" aria-hidden />
    </label>
  );
}

/* ---------- Page header ---------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ui-page-header">
      <div>
        <h1 className="ui-page-header__title">{title}</h1>
        {subtitle && <p className="ui-page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-page-header__actions">{actions}</div>}
    </div>
  );
}


/* ---------- Pagination ---------- */
export function Pagination({ page, pageSize, total, onChange }: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="ui-pagination" aria-label="Pagination">
      <span className="ui-pagination__info">
        {from}–{to} of {total}
      </span>
      <div className="ui-pagination__controls">
        <Button variant="secondary" size="sm" onClick={() => onChange(page - 1)} disabled={page <= 1}>
          Previous
        </Button>
        <span className="ui-pagination__page">
          Page {page} / {pages}
        </span>
        <Button variant="secondary" size="sm" onClick={() => onChange(page + 1)} disabled={page >= pages}>
          Next
        </Button>
      </div>
    </nav>
  );
}
