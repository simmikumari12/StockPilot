'use client'

import { useMemo, useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store/app-store'
import { consumptionSeries, seriesTotals, type RangeKey } from '@/lib/services/analytics'
import { formatCurrency, formatNumber, formatPercent, formatShortDate } from '@/lib/utils/format'
import { Card, CardHeader, Segmented } from '@/components/shared/primitives'
import { cn } from '@/lib/utils'

export function ConsumptionChart({ propertyId, title = 'Consumption trend' }: { propertyId?: string; title?: string }) {
  const [range, setRange] = useState<RangeKey>('30D')
  const [mode, setMode] = useState<'cost' | 'units'>('cost')
  const { anchor, inventory, products } = useAppStore(useShallow((s) => ({ anchor: s.anchor, inventory: s.inventory, products: s.products })))
  const data = useMemo(() => consumptionSeries({ anchor, inventory, products, range, propertyId, mode }), [anchor, inventory, products, range, propertyId, mode])
  const totals = seriesTotals(data)
  const fmt = (n: number) => (mode === 'cost' ? formatCurrency(n, true) : formatNumber(n))

  return (
    <Card>
      <CardHeader
        title={title}
        description="Actual usage versus the previous period, with a forecast confidence band."
        actions={
          <>
            <Segmented label="Measure" value={mode} onChange={setMode} options={[{ value: 'cost', label: 'Cost' }, { value: 'units', label: 'Units' }]} />
            <Segmented label="Date range" value={range} onChange={setRange} options={['7D', '30D', '90D', '1Y'] as const} />
          </>
        }
      />
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2 px-5 pt-4">
        <div className="flex flex-col">
          <span className="text-2xl font-medium tabular tracking-tight">{fmt(totals.actual)}</span>
          <span className="text-xs text-muted-foreground">Consumed this period</span>
        </div>
        <span className={cn('pb-5 text-xs font-medium tabular', totals.change > 0 ? 'text-warning' : 'text-success')}>
          {formatPercent(totals.change)} vs previous
        </span>
        <div className="ml-auto flex items-center gap-4 pb-5 text-xs text-muted-foreground">
          <Legend className="bg-chart-1" label="Actual" />
          <Legend className="bg-chart-2" label="Previous period" dashed />
          <Legend className="bg-chart-1/30" label="Forecast" />
        </div>
      </div>
      <div className="h-64 px-2 pb-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id={`fill-${propertyId ?? 'all'}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="ts" tickFormatter={(t) => formatShortDate(t)} tickLine={false} axisLine={false} minTickGap={40} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
            <YAxis tickFormatter={(v) => (mode === 'cost' ? `$${Math.round(v)}` : String(Math.round(v)))} tickLine={false} axisLine={false} width={48} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
            <Tooltip content={<ChartTooltip fmt={fmt} />} cursor={{ stroke: 'var(--border)' }} />
            <Area dataKey="band" stroke="none" fill="var(--chart-1)" fillOpacity={0.1} isAnimationActive={false} />
            <Area dataKey="actual" stroke="var(--chart-1)" strokeWidth={2} fill={`url(#fill-${propertyId ?? 'all'})`} dot={false} animationDuration={500} />
            <Line dataKey="previous" stroke="var(--chart-2)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            <Line dataKey="forecast" stroke="var(--chart-1)" strokeWidth={1.5} strokeDasharray="2 3" dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function Legend({ className, label, dashed }: { className: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-0.5 w-3 rounded-full', className, dashed && 'opacity-80')} />
      {label}
    </span>
  )
}

interface TooltipPayload {
  payload: { ts: number; actual: number | null; previous: number | null; forecast: number | null; band: [number, number] | null }
}

function ChartTooltip({ active, payload, fmt }: { active?: boolean; payload?: TooltipPayload[]; fmt: (n: number) => string }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="flex min-w-40 flex-col gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <span className="font-medium text-foreground">{formatShortDate(p.ts)}</span>
      {p.actual !== null && <Row label="Actual" value={fmt(p.actual)} />}
      {p.previous !== null && <Row label="Previous" value={fmt(p.previous)} />}
      {p.actual === null && p.forecast !== null && <Row label="Forecast" value={fmt(p.forecast)} />}
      {p.actual === null && p.band && <Row label="Range" value={`${fmt(p.band[0])}–${fmt(p.band[1])}`} />}
    </div>
  )
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <span className="flex justify-between gap-4 text-muted-foreground">
    {label}
    <span className="font-medium tabular text-foreground">{value}</span>
  </span>
)
