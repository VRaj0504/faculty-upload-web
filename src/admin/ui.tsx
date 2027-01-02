import { useEffect, type ReactNode } from 'react';

export function PageHead({ title, sub, right }: { title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {right ? <div className="adm-head-right">{right}</div> : null}
    </div>
  );
}

export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={`adm-switch${on ? ' on' : ''}`}
      onClick={() => onChange(!on)}
    >
      <span />
    </button>
  );
}

export function Msg({ err, ok, onRetry }: { err?: string; ok?: string; onRetry?: () => void }) {
  if (err) {
    return (
      <div className="notice notice-error adm-msg" role="alert">
        <span>{err}</span>
        {onRetry && <button type="button" className="button-secondary" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  if (ok) return <div className="notice notice-ok" role="status">{ok}</div>;
  return null;
}

export function Tag({ tone, children }: { tone: 'blue' | 'mint' | 'peach' | 'pink' | 'lilac' | 'yellow' | 'grey'; children: ReactNode }) {
  return <span className={`adm-tag adm-tag-${tone}`}>{children}</span>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="adm-loading">{label}</div>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', key);
    };
  }, [onClose]);
  return (
    <div className="adm-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-modal card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-modal-head">
          <h2>{title}</h2>
          <button type="button" className="adm-modal-x" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
