'use client'

import type { LucideIcon } from 'lucide-react'
import type { Priority, RestockStatus, StockStatus } from '@/types'
import { STATUS_LABEL } from '@/lib/services/metrics'
import { cn } from '@/lib/utils'

const STATUS_STYLE: Record<StockStatus, string> = {
  healthy: 'bg-success-soft text-success',
  low: 'bg-warning-soft text-warning',
  critical: 'bg-critical-soft text-critical',
  out: 'bg-critical text-primary-foreground',
}

export function StatusPill({ status, className }: { status: StockStatus; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', STATUS_STYLE[status], className)}>
      {status !== 'out' && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {STATUS_LABEL[status]}
    </span>
  )
}

const REQ_STYLE: Record<RestockStatus, [string, string]> = {
  pending: ['Pending', 'bg-warning-soft text-warning'],
  approved: ['Approved', 'bg-info-soft text-info'],
  ordered: ['Ordered', 'bg-accent text-accent-foreground'],
  in_transit: ['In transit', 'bg-info-soft text-info'],
  delivered: ['Delivered', 'bg-success-soft text-success'],
  rejected: ['Rejected', 'bg-muted text-muted-foreground'],
}

export function RequestStatusPill({ status }: { status: RestockStatus }) {
  const [label, style] = REQ_STYLE[status]
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', style)}>{label}</span>
}

const PRIORITY_STYLE: Record<Priority, string> = {
  urgent: 'text-critical',
  high: 'text-warning',
  normal: 'text-muted-foreground',
  low: 'text-subtle',
}

export function PriorityTag({ priority }: { priority: Priority }) {
  const bars = { urgent: 3, high: 3, normal: 2, low: 1 }[priority]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium capitalize', PRIORITY_STYLE[priority])}>
      <span className="flex items-end gap-px" aria-hidden="true">
        {[1, 2, 3].map((b) => (
          <span key={b} className={cn('w-[3px] rounded-[1px]', b <= bars ? 'bg-current' : 'bg-border')} style={{ height: 4 + b * 3 }} />
        ))}
      </span>
      {priority}
    </span>
  )
}

export function StockBar({ quantity, min, status }: { quantity: number; min: number; status: StockStatus }) {
  const pct = Math.min(100, (quantity / Math.max(1, min * 1.5)) * 100)
  const color = status === 'healthy' ? 'bg-success' : status === 'low' ? 'bg-warning' : 'bg-critical'
  return (
    <div className="h-1 w-16 overflow-hidden rounded-full bg-muted" role="presentation">
      <div className={cn('h-full rounded-full transition-all duration-300', color)} style={{ width: `${Math.max(pct, quantity > 0 ? 4 : 0)}%` }} />
    </div>
  )
}

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('min-w-0 rounded-xl border bg-card text-card-foreground shadow-soft', className)} {...props}>
      {children}
    </div>
  )
}

export function CardHeader({ title, description, actions, className }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 px-5 pt-4', className)}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-sm font-medium text-foreground">{title}</h2>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground md:text-2xl">{title}</h1>
        {description && <div className="text-sm text-muted-foreground text-pretty">{description}</div>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  )
}

export function Stat({ label, value, sub, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-lg font-medium tabular tracking-tight text-foreground">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  )
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-dashed px-2 py-0.5 text-[11px] font-medium text-muted-foreground', className)}>
      <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
      Synthetic demo data
    </span>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[] | { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const opts = (options as (T | { value: T; label: string })[]).map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-8 items-center rounded-lg bg-muted p-0.5">
      {opts.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-7 rounded-md px-2.5 text-xs font-medium transition-colors duration-150',
            value === o.value ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const initials = name === 'StockPilot' ? 'SP' : name.split(' ').map((n) => n[0]).join('').slice(0, 2)
  return (
    <span
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
        name === 'StockPilot' ? 'bg-forest text-forest-foreground' : 'bg-accent text-accent-foreground',
        className,
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}
