import { useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Eye, EyeOff, Inbox, Loader2, Search } from 'lucide-react';
import { cn } from '../../lib/format';
import type { Tone } from '../lib';

/* ---------- Buttons ---------- */

/** Full class names, so Tailwind keeps every variant in the build. */
const VARIANT = { primary: 'a-btn-primary', dark: 'a-btn-dark', outline: 'a-btn-outline', ghost: 'a-btn-ghost', danger: 'a-btn-danger' } as const;
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'dark' | 'outline' | 'ghost' | 'danger'; busy?: boolean };
export const Btn = ({ variant = 'dark', busy, className, children, disabled, ...rest }: BtnProps) => (
  <button {...rest} disabled={disabled || busy} className={cn('a-btn', VARIANT[variant], className)}>
    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {children}
  </button>
);

export const BtnLink = ({ to, variant = 'outline', className, children }: { to: string; variant?: BtnProps['variant']; className?: string; children: ReactNode }) => (
  <Link to={to} className={cn('a-btn', VARIANT[variant], className)}>{children}</Link>
);

/* ---------- Page structure ---------- */

export const PageHeader = ({ title, intro, back, actions, status }: { title: string; intro?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode; status?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 max-w-3xl">
      {back && (
        <Link to={back.to} className="mb-2 inline-flex items-center gap-1 text-[0.88em] font-semibold text-link hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> {back.label}
        </Link>
      )}
      <h1 className="a-h1">{title}</h1>
      {intro && <p className="mt-2 text-[0.95em] leading-relaxed text-muted">{intro}</p>}
    </div>
    {(actions || status) && <div className="flex flex-wrap items-center gap-2">{status}{actions}</div>}
  </div>
);

export const Card = ({ title, sub, action, children, className, bodyClass, id }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string; id?: string }) => (
  <section id={id} className={cn('min-w-0 rounded-card border border-line bg-surface-2', className)}>
    {(title || action) && (
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          {title && <h2 className="text-[1em] font-bold normal-case tracking-normal" style={{ fontFamily: 'inherit', lineHeight: 1.3 }}>{title}</h2>}
          {sub && <p className="mt-0.5 text-[0.82em] text-muted">{sub}</p>}
        </div>
        {action && <div className="shrink-0 text-[0.85em]">{action}</div>}
      </div>
    )}
    <div className={cn('p-5', bodyClass)}>{children}</div>
  </section>
);

/** Two columns: main settings on the left, a narrow side column (connection, help) on the right. */
export const SplitLayout = ({ main, side }: { main: ReactNode; side: ReactNode }) => (
  <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="min-w-0 space-y-5">{main}</div>
    <div className="space-y-5">{side}</div>
  </div>
);

export const Kpi = ({ label, value, hint, tone, icon, to }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'bad' | 'ok'; icon?: ReactNode; to?: string }) => {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="a-eyebrow">{label}</p>
        {icon && <span className="text-muted" aria-hidden="true">{icon}</span>}
      </div>
      <p className={cn('mt-2 font-display text-[2.1em] font-extrabold leading-none tabular-nums', tone === 'bad' && 'text-danger', tone === 'ok' && 'text-success')}>{value}</p>
      {hint && <p className="mt-1.5 text-[0.8em] text-muted">{hint}</p>}
    </>
  );
  const cls = 'block rounded-card border border-line bg-surface-2 p-4 transition';
  return to ? <Link to={to} className={cn(cls, 'hover:border-fg/30')}>{body}</Link> : <div className={cls}>{body}</div>;
};

/* ---------- Status ---------- */

const TONES: Record<Tone, string> = {
  ok: 'border-success/30 bg-success/10 text-success',
  warn: 'border-amber-500/40 bg-amber-400/15 text-amber-700 dark:text-amber-300',
  bad: 'border-danger/30 bg-danger/10 text-danger',
  info: 'border-link/30 bg-link/10 text-link',
  brand: 'border-navy/20 bg-navy text-lime dark:border-lime/40 dark:bg-lime/15',
  muted: 'border-line bg-fg/5 text-muted',
};
export const Pill = ({ tone = 'muted', children, className }: { tone?: Tone; children: ReactNode; className?: string }) => (
  <span className={cn('a-pill', TONES[tone], className)}>{children}</span>
);

export const SampleBadge = () => <Pill tone="warn">Sample data</Pill>;

/* ---------- Form fields ---------- */

export const Field = ({ label, help, children, badge, className }: { label: string; help?: ReactNode; children: (id: string) => ReactNode; badge?: ReactNode; className?: string }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="a-label flex items-center gap-2">{label}{badge}</label>
      {children(id)}
      {help && <p className="a-help">{help}</p>}
    </div>
  );
};

export const TextInput = ({ label, help, badge, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; help?: ReactNode; badge?: ReactNode }) => (
  <Field label={label} help={help} badge={badge} className={className}>{(id) => <input id={id} className="a-input" {...rest} />}</Field>
);

export const TextArea = ({ label, help, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; help?: ReactNode }) => (
  <Field label={label} help={help} className={className}>{(id) => <textarea id={id} rows={4} className="a-input" {...rest} />}</Field>
);

export const Select = ({ label, help, className, options, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; help?: ReactNode; options: { value: string; label: string }[] }) => (
  <Field label={label} help={help} className={className}>
    {(id) => (
      <select id={id} className="a-input" {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )}
  </Field>
);

/** Secret input: never shows a saved value, only whether one is set. */
export const SecretInput = ({ label, isSet, value, onChange, help, serverOnly }: { label: string; isSet: boolean; value: string; onChange: (v: string) => void; help?: ReactNode; serverOnly?: boolean }) => {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} help={help} badge={<Pill tone={isSet ? 'ok' : 'muted'}>{serverOnly ? 'Set on the server' : isSet ? 'Set' : 'Not set'}</Pill>}>
      {(id) => (
        <div className="relative">
          <input id={id} type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} disabled={serverOnly}
            placeholder={serverOnly ? 'Set as an environment variable' : isSet ? 'Saved. Paste a new key to replace it' : 'Paste the key'}
            value={value} onChange={(e) => onChange(e.target.value)} className="a-input !pr-10 font-mono text-[0.88em]" />
          {!serverOnly && (
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1/2 grid grid-cols-1 h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted hover:text-fg" aria-label={show ? 'Hide key' : 'Show key'}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
      )}
    </Field>
  );
};

export const Check = ({ label, help, checked, onChange, disabled }: { label: ReactNode; help?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className={cn('flex cursor-pointer items-start gap-2.5', disabled && 'cursor-not-allowed opacity-60')}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-navy dark:accent-lime" />
    <span>
      <span className="block text-[0.93em] font-semibold">{label}</span>
      {help && <span className="mt-0.5 block text-[0.82em] text-muted">{help}</span>}
    </span>
  </label>
);

export const Segmented = <T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex rounded-btn border border-line bg-surface p-0.5">
    {options.map((o) => (
      <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
        className={cn('min-h-[34px] rounded-[6px] px-3.5 text-[0.88em] font-bold transition', value === o.value ? 'bg-lime text-navy shadow-sm' : 'text-muted hover:text-fg')}>
        {o.label}
      </button>
    ))}
  </div>
);

/** Pill-style filter tabs with counts. */
export const FilterTabs = <T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) => (
  <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist">
    {options.map((o) => (
      <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
        className={cn('inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.85em] font-bold transition',
          value === o.value ? 'border-navy bg-navy text-white dark:border-lime dark:bg-lime dark:text-navy' : 'border-line bg-surface-2 text-fg hover:border-fg/40')}>
        {o.label}
        {o.count !== undefined && <span className={cn('rounded-full px-1.5 text-[0.85em] tabular-nums', value === o.value ? 'bg-white/20 dark:bg-navy/15' : 'bg-fg/10')}>{o.count}</span>}
      </button>
    ))}
  </div>
);

export const SearchBox = ({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) => (
  <label className={cn('relative block', className)}>
    <span className="sr-only">{placeholder}</span>
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="a-input !pl-9" />
  </label>
);

/* ---------- Feedback ---------- */

export const Empty = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-[0.92em] text-muted">
    <span className="text-muted/70">{icon ?? <Inbox className="h-6 w-6" />}</span>
    {children}
  </div>
);

export const Loading = ({ rows = 4 }: { rows?: number }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-btn bg-fg/[0.06]" />)}
  </div>
);

export const Notice = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) => (
  <div className={cn('mb-5 rounded-card border px-4 py-3 text-[0.9em] leading-relaxed', tone === 'warn' ? 'border-amber-500/40 bg-amber-400/10' : 'border-line bg-surface-2')}>{children}</div>
);

/** Clickable list row with chevron, used for settings and integration links. */
export const LinkRow = ({ to, title, sub, right }: { to: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) => (
  <Link to={to} className="flex items-center gap-3 rounded-card border border-line bg-surface-2 px-4 py-3.5 transition hover:border-fg/30">
    <div className="min-w-0 flex-1">
      <p className="font-bold">{title}</p>
      {sub && <p className="mt-0.5 text-[0.84em] text-muted">{sub}</p>}
    </div>
    {right}
    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
  </Link>
);

/** Small description list used on detail pages. */
export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[0.92em]">
    {items.map(([k, v]) => (
      <div key={k} className="contents">
        <dt className="text-muted">{k}</dt>
        <dd className="min-w-0 break-words font-semibold">{v}</dd>
      </div>
    ))}
  </dl>
);

/** A small in-page confirm dialog (no browser pop-ups). Escape or the backdrop cancels. */
export const ConfirmDialog = ({ open, title, body, confirmLabel = 'Delete', busy, onConfirm, onCancel }: {
  open: boolean; title: string; body?: ReactNode; confirmLabel?: string; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) => {
  const id = useId();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-navy/50 p-4" onClick={onCancel}
      onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby={id} className="w-full max-w-md rounded-panel border border-line bg-bg p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id={id} className="text-lg font-bold">{title}</h2>
        {body && <div className="mt-2 text-[0.92em] text-muted">{body}</div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Btn variant="outline" type="button" onClick={onCancel} autoFocus>Cancel</Btn>
          <Btn variant="danger" type="button" busy={busy} onClick={onConfirm}>{confirmLabel}</Btn>
        </div>
      </div>
    </div>
  );
};
