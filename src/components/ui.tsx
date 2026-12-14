import { clsx } from 'clsx';
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function cn(...a: Parameters<typeof clsx>) {
  return clsx(...a);
}

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';
export function Button({ variant = 'outline', size = 'md', className, loading, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md'; loading?: boolean }) {
  return (
    <button
      {...p}
      disabled={p.disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        variant === 'primary' && 'bg-forest-700 text-white hover:bg-forest',
        variant === 'outline' && 'border border-line bg-white text-forest-700 hover:border-forest-500',
        variant === 'ghost' && 'text-forest-700 hover:bg-mint-100',
        variant === 'danger' && 'border border-rose-soft bg-white text-rose-ink hover:bg-rose-soft',
        className,
      )}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('rounded-card border border-line bg-white p-5', className)}>{children}</section>;
}

type Tone = 'green' | 'amber' | 'grey' | 'blue' | 'rose';
export function Pill({ tone = 'grey', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold',
      tone === 'green' && 'bg-mint-100 text-forest-600',
      tone === 'amber' && 'bg-amber-soft text-amber-ink',
      tone === 'grey' && 'bg-mint-50 text-ink-soft border border-line',
      tone === 'blue' && 'bg-[#e4ebf6] text-[#2b4a7a]',
      tone === 'rose' && 'bg-rose-soft text-rose-ink')}>
      {children}
    </span>
  );
}

export function Spinner({ small }: { small?: boolean }) {
  return (
    <span role="status" aria-label="Loading"
      className={cn('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', small ? 'h-3 w-3' : 'h-5 w-5')} />
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex items-center gap-3 p-8 text-ink-soft"><Spinner /> {label}</div>;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  const msg = (error as Error)?.message ?? String(error);
  return (
    <div role="alert" className="flex items-start justify-between gap-4 rounded-lg border border-rose-soft bg-rose-soft/50 p-3 text-sm text-rose-ink">
      <span>{msg}</span>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function Notice({ tone = 'green', children }: { tone?: 'green' | 'amber'; children: ReactNode }) {
  return (
    <div className={cn('rounded-lg border-l-4 px-4 py-3 text-sm',
      tone === 'green' ? 'border-forest-500 bg-mint-100 text-forest-700' : 'border-amber-ink bg-amber-soft text-amber-ink')}>
      {children}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink-soft">
      <p className="font-bold text-ink">{title}</p>
      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mint-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className="h-full rounded-full bg-forest-500 transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-forest">{title}</h1>
        {sub && <div className="mt-1 text-sm text-ink-soft">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="mb-4 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn('rounded-lg border px-3 py-1.5 text-sm font-bold transition-colors',
            value === t.value ? 'border-forest-700 bg-forest-700 text-white' : 'border-line bg-white text-ink-soft hover:border-forest-500')}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('input,select,textarea,button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-forest/40 p-4 pt-16" onMouseDown={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={cn('w-full rounded-card bg-white p-6 shadow-xl', wide ? 'max-w-2xl' : 'max-w-lg')}>
        <h2 className="mb-4 text-xl font-black text-forest">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, required, help, error, children, htmlFor }:
  { label: string; required?: boolean; help?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="mb-4">
      <label className="field-label" htmlFor={htmlFor}>{label}{required && <span className="text-rose-ink"> *</span>}</label>
      {children}
      {help && <p className="mt-1 text-xs text-ink-muted">{help}</p>}
      {error && <p className="mt-1 text-xs font-bold text-rose-ink">{error}</p>}
    </div>
  );
}

export function fmtDate(s?: string | null) {
  return s ? new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
}
export function fmtDateTime(s?: string | null) {
  return s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
}
