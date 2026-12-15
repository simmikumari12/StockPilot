'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { useLookups, usePortfolio } from '@/hooks/use-demo'
import { daysRemaining, requestTotal, stockStatus } from '@/lib/services/metrics'
import { formatCurrency, formatDays, formatNumber, timeAgo } from '@/lib/utils/format'
import { Card, CardHeader, Initials, PriorityTag, RequestStatusPill, StatusPill } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function KpiStrip() {
  const m = usePortfolio()
  const anomalies = useAppStore((s) => s.anomalies.filter((a) => a.status !== 'resolved').length)
  const kpis = [
    { label: 'Inventory value on hand', value: formatCurrency(m.totalValue, true), sub: `${formatNumber(m.totalItems)} tracked records`, href: '/inventory' },
    { label: 'Items below threshold', value: formatNumber(m.lowStockCount), sub: `${m.criticalCount} critical or out of stock`, href: '/inventory?status=attention', tone: m.criticalCount > 0 ? 'critical' : undefined },
    { label: 'Open restock requests', value: formatNumber(m.pendingCount), sub: `${formatCurrency(m.pendingCost, true)} awaiting fulfillment`, href: '/restocking' },
    { label: 'Open anomalies', value: formatNumber(anomalies), sub: 'Unusual consumption flagged', href: '/anomalies', tone: anomalies ? 'warning' : undefined },
  ]
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card shadow-soft lg:grid-cols-4">
      {kpis.map((k, i) => (
        <Link
          key={k.label}
          href={k.href}
          className={cn(
            'group flex flex-col gap-1.5 p-5 transition-colors hover:bg-muted/40',
            i % 2 === 1 && 'border-l',
            i >= 2 && 'border-t lg:border-t-0',
            i === 2 && 'lg:border-l',
          )}
        >
          <span className="flex items-center justify-between text-xs text-muted-foreground">
            {k.label}
            <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
          </span>
          <span className="text-2xl font-medium tabular tracking-tight text-foreground">{k.value}</span>
          <span className={cn('text-xs', k.tone === 'critical' ? 'text-critical' : k.tone === 'warning' ? 'text-warning' : 'text-muted-foreground')}>{k.sub}</span>
        </Link>
      ))}
    </div>
  )
}

export function PortfolioHealth() {
  const m = usePortfolio()
  const total = m.healths.length
  const b = m.propertyHealthBuckets
  const segs = [
    { label: 'Healthy', value: b.healthy, color: 'bg-success' },
    { label: 'Needs attention', value: b.attention, color: 'bg-warning' },
    { label: 'Critical', value: b.critical, color: 'bg-critical' },
  ]
  return (
    <Card className="flex flex-col">
      <CardHeader title="Portfolio health" description={`${total} properties across Atlanta`} />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={segs.map((s) => `${s.value} ${s.label}`).join(', ')}>
          {segs.map((s) => (
            <div key={s.label} className={cn('h-full transition-all duration-500', s.color)} style={{ width: total ? `${(s.value / total) * 100}%` : '0%' }} />
          ))}
        </div>
        <ul className="flex flex-col gap-2.5">
          {segs.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-sm">
              <span className={cn('size-2 rounded-full', s.color)} />
              <span className="text-muted-foreground">{s.label}</span>
              <span className="ml-auto font-medium tabular">{s.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

export function AiBriefing() {
  const m = usePortfolio()
  const inventory = useAppStore((s) => s.inventory)
  const soon = inventory.filter((i) => daysRemaining(i) <= 5).length
  return (
    <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl bg-forest p-5 text-forest-foreground">
      <div className="flex items-center gap-2 text-xs font-medium text-forest-muted">
        <Sparkles className="size-3.5" />
        Morning briefing
      </div>
      <p className="text-[15px] leading-relaxed text-pretty">
        {m.propertyHealthBuckets.critical} properties are at critical stock levels and {soon} items will deplete within five days. Approving the {m.pendingCount} open
        requests ({formatCurrency(m.pendingCost, true)}) would clear most of the risk before the weekend check-in wave.
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button size="sm" className="bg-forest-foreground text-forest hover:bg-forest-foreground/90" render={<Link href="/assistant?q=Which properties need immediate attention?" />} nativeButton={false}>
          Ask StockPilot
          <ArrowRight data-icon="inline-end" />
        </Button>
        <Button size="sm" variant="ghost" className="text-forest-foreground hover:bg-forest-raised hover:text-forest-foreground" render={<Link href="/restocking" />} nativeButton={false}>
          Review requests
        </Button>
      </div>
    </div>
  )
}

export function AttentionList() {
  const m = usePortfolio()
  const list = m.healths
    .filter((h) => h.health !== 'healthy')
    .sort((a, b) => b.counts.out * 3 + b.counts.critical * 2 + b.counts.low - (a.counts.out * 3 + a.counts.critical * 2 + a.counts.low))
    .slice(0, 6)
  return (
    <Card>
      <CardHeader
        title="Properties needing attention"
        description="Ranked by severity of low and depleted items"
        actions={
          <Button variant="ghost" size="sm" render={<Link href="/properties?health=critical" />} nativeButton={false}>
            View all
          </Button>
        }
      />
      <ul className="flex flex-col p-2">
        {list.map((h) => {
          const worst = [...h.items].sort((a, b) => daysRemaining(a) - daysRemaining(b))[0]
          return (
            <li key={h.property.id}>
              <Link href={`/properties/${h.property.id}`} className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50">
                <Image src={h.property.image || '/placeholder.svg'} alt="" width={40} height={40} className="size-10 rounded-md object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{h.property.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {h.counts.out > 0 && `${h.counts.out} out · `}
                    {h.counts.critical > 0 && `${h.counts.critical} critical · `}
                    {h.counts.low} low · next out in {worst ? formatDays(daysRemaining(worst)) : '—'}
                  </span>
                </div>
                <StatusPill status={h.health === 'critical' ? (h.counts.out ? 'out' : 'critical') : 'low'} />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function PendingRequests() {
  const requests = useAppStore((s) => s.requests)
  const { propertyMap } = useLookups()
  const list = requests.filter((r) => r.status === 'pending').slice(0, 5)
  return (
    <Card>
      <CardHeader
        title="Pending approvals"
        description={`${requests.filter((r) => r.status === 'pending').length} requests waiting on you`}
        actions={
          <Button variant="ghost" size="sm" render={<Link href="/restocking" />} nativeButton={false}>
            Open queue
          </Button>
        }
      />
      <ul className="flex flex-col divide-y px-5 pt-2 pb-3">
        {list.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-medium">{propertyMap.get(r.propertyId)?.name}</span>
              <span className="text-xs text-muted-foreground">
                {r.lines.length} items · {timeAgo(r.createdAt)}
              </span>
            </div>
            <PriorityTag priority={r.priority} />
            <span className="w-20 text-right text-sm font-medium tabular">{formatCurrency(requestTotal(r))}</span>
            <RequestStatusPill status={r.status} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function RecentActivity() {
  const activity = useAppStore((s) => s.activity).slice(0, 7)
  return (
    <Card>
      <CardHeader
        title="Recent activity"
        actions={
          <Button variant="ghost" size="sm" render={<Link href="/activity" />} nativeButton={false}>
            View log
          </Button>
        }
      />
      <ol className="flex flex-col gap-4 p-5">
        {activity.map((a) => (
          <li key={a.id} className="flex gap-3">
            <Initials name={a.actor} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-[13px] leading-snug text-foreground">{a.message}</p>
              <span className="text-[11px] text-muted-foreground">
                {a.actor} · {timeAgo(a.timestamp)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}

export function DepletingSoon() {
  const inventory = useAppStore((s) => s.inventory)
  const { productMap, propertyMap } = useLookups()
  const list = [...inventory].sort((a, b) => daysRemaining(a) - daysRemaining(b)).slice(0, 6)
  return (
    <Card>
      <CardHeader title="Depleting soonest" description="Based on trailing daily consumption" />
      <ul className="flex flex-col divide-y px-5 pt-2 pb-3">
        {list.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm">{productMap.get(i.productId)?.name}</span>
              <span className="truncate text-xs text-muted-foreground">{propertyMap.get(i.propertyId)?.name}</span>
            </div>
            <span className="text-xs tabular text-muted-foreground">{formatDays(daysRemaining(i))}</span>
            <StatusPill status={stockStatus(i)} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
