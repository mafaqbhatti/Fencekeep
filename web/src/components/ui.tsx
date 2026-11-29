import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

export function Page({ title, subtitle, actions, children, wide = false }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx('mx-auto w-full px-5 py-8 sm:px-8', wide ? 'max-w-6xl' : 'max-w-4xl')}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

export function Card({ children, className, as: As = 'div', ...rest }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' } & Record<string, unknown>) {
  return (
    <As className={cx('rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,49,53,0.04)]', className)} {...rest}>
      {children}
    </As>
  )
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 flex items-center justify-between gap-2 first:mt-0">
      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-accent-ink">{children}</h2>
      {aside}
    </div>
  )
}

type Tone = 'neutral' | 'accent' | 'danger' | 'warn' | 'ok'
const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted border-line',
  accent: 'bg-accent-soft text-accent-ink border-accent/25',
  danger: 'bg-danger-soft text-danger border-copper/30',
  warn: 'bg-warn-soft text-warn border-copper/25',
  ok: 'bg-ok-soft text-ok border-accent/25',
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium', TONES[tone], className)}>{children}</span>
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg font-semibold hover:brightness-105 shadow-xs',
  secondary: 'border border-line-strong bg-surface text-fg hover:border-accent/50 hover:bg-surface-2',
  ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
  danger: 'border border-copper/40 bg-danger-soft text-danger hover:bg-copper hover:text-white',
}

export function Button({ variant = 'secondary', loading = false, icon, children, className, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={cx('h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-faint transition focus:border-accent focus:outline-none', className)}
    />
  )
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...rest}
      className={cx('w-full resize-y rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-faint transition focus:border-accent focus:outline-none', className)}
    />
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin text-accent-ink" /> {label ?? 'Loading…'}
    </div>
  )
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center">
      {icon && <div className="mb-3 rounded-xl bg-accent-soft p-3 text-accent-ink">{icon}</div>}
      <p className="text-sm font-semibold text-fg">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  )
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null
  const message = error instanceof Error ? error.message : String(error)
  return <p className="rounded-lg border border-copper/30 bg-danger-soft px-3 py-2 text-sm text-danger">{message}</p>
}

export function Meter({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'warn' | 'danger' }) {
  const color = tone === 'accent' ? 'bg-accent' : tone === 'warn' ? 'bg-copper' : 'bg-danger'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${Math.max(3, Math.min(100, value * 100))}%` }} />
    </div>
  )
}

export function Avatar({ handle, size = 28, departed = false }: { handle: string; size?: number; departed?: boolean }) {
  // Deterministic tint from the brand teal/copper spectrum; works offline with high contrast.
  let hash = 0
  for (const ch of handle) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const warm = hash % 3 === 0
  return (
    <span
      title={handle}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-semibold uppercase',
        warm ? 'border-copper/30 bg-copper-soft text-copper' : 'border-accent/30 bg-accent-soft text-accent-ink',
        departed && 'opacity-55 grayscale',
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {handle.slice(0, 2)}
    </span>
  )
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right text-fg">{children}</span>
    </div>
  )
}
