import type { ConsumptionGroup, InventoryItem, Product } from '@/types'
import { noise } from '@/lib/mock-data/random'

const DAY = 86_400_000

export type RangeKey = '7D' | '30D' | '90D' | '1Y'
export const RANGE_DAYS: Record<RangeKey, number> = { '7D': 7, '30D': 30, '90D': 90, '1Y': 365 }

/** Seasonal multiplier: summer and holiday peaks typical for Atlanta short-term rentals. */
export function seasonality(ms: number) {
  const d = new Date(ms)
  const doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / DAY
  const summer = 0.14 * Math.cos(((doy - 190) / 365) * 2 * Math.PI)
  const holiday = doy > 340 || doy < 4 ? 0.08 : 0
  const weekend = [5, 6].includes(d.getUTCDay()) ? 0.16 : d.getUTCDay() === 0 ? 0.06 : -0.05
  return 1 + summer + holiday + weekend
}

export interface SeriesPoint {
  ts: number
  label: string
  actual: number | null
  previous: number | null
  forecast: number | null
  band: [number, number] | null
}

interface SeriesOptions {
  anchor: number
  inventory: InventoryItem[]
  products: Product[]
  range: RangeKey
  propertyId?: string
  group?: ConsumptionGroup
  mode: 'units' | 'cost'
}

export function baseDailyDemand({ inventory, products, propertyId, group, mode }: Omit<SeriesOptions, 'anchor' | 'range'>) {
  const productMap = new Map(products.map((p) => [p.id, p]))
  let total = 0
  for (const it of inventory) {
    if (propertyId && it.propertyId !== propertyId) continue
    const product = productMap.get(it.productId)
    if (!product) continue
    if (group && product.group !== group) continue
    total += mode === 'cost' ? it.dailyUsage * product.unitCost : it.dailyUsage
  }
  return total
}

export function consumptionSeries(opts: SeriesOptions): SeriesPoint[] {
  const base = baseDailyDemand(opts)
  const days = RANGE_DAYS[opts.range]
  const key = `${opts.propertyId ?? 'all'}-${opts.group ?? 'all'}`
  const bucket = opts.range === '1Y' ? 7 : 1
  const historyBuckets = Math.ceil(days / bucket)
  const forecastBuckets = Math.max(3, Math.round(historyBuckets * 0.3))
  const today = Math.floor(opts.anchor / DAY) * DAY
  const value = (ms: number, offset = 0) => {
    let sum = 0
    for (let i = 0; i < bucket; i++) {
      const t = ms + i * DAY
      sum += base * seasonality(t) * (1 + 0.07 * noise(key, Math.floor(t / DAY) + offset))
    }
    return sum
  }
  const points: SeriesPoint[] = []
  for (let b = historyBuckets - 1; b >= 0; b--) {
    const ts = today - b * bucket * DAY
    points.push({
      ts,
      label: '',
      actual: round(value(ts) * (1 - b * 0.0004)),
      previous: round(value(ts - days * DAY, 97) * 0.93),
      forecast: null,
      band: null,
    })
  }
  const last = points[points.length - 1]
  last.forecast = last.actual
  last.band = [last.actual!, last.actual!]
  for (let b = 1; b <= forecastBuckets; b++) {
    const ts = today + b * bucket * DAY
    let f = 0
    for (let i = 0; i < bucket; i++) f += base * seasonality(ts + i * DAY) * 1.03
    const spread = f * (0.05 + 0.012 * b)
    points.push({ ts, label: '', actual: null, previous: null, forecast: round(f), band: [round(f - spread), round(f + spread)] })
  }
  return points
}

export function seriesTotals(points: SeriesPoint[]) {
  const actual = points.reduce((s, p) => s + (p.actual ?? 0), 0)
  const previous = points.reduce((s, p) => s + (p.previous ?? 0), 0)
  const forecast = points.filter((p) => p.actual === null).reduce((s, p) => s + (p.forecast ?? 0), 0)
  return { actual, previous, forecast, change: previous ? ((actual - previous) / previous) * 100 : 0 }
}

/** Month-over-month consumption by group, derived from the same demand model. */
export function groupBreakdown(anchor: number, inventory: InventoryItem[], products: Product[], mode: 'units' | 'cost' = 'cost') {
  const groups: ConsumptionGroup[] = ['Toiletries', 'Linens', 'Cleaning supplies', 'Kitchen essentials', 'Paper products', 'Guest amenities']
  return groups
    .map((group) => {
      const base = baseDailyDemand({ inventory, products, group, mode })
      let current = 0
      let prior = 0
      for (let i = 0; i < 30; i++) {
        const t = anchor - i * DAY
        current += base * seasonality(t) * (1 + 0.06 * noise(group, i))
        prior += base * seasonality(t - 30 * DAY) * (1 + 0.06 * noise(group, i + 40)) * (0.9 + 0.12 * (noise(group, 'mom') + 1) / 2)
      }
      return { group, current: round(current), prior: round(prior), change: ((current - prior) / prior) * 100 }
    })
    .sort((a, b) => b.current - a.current)
}

/** Twelve monthly totals of operating spend for analytics. */
export function monthlySpend(anchor: number, inventory: InventoryItem[], products: Product[]) {
  const base = baseDailyDemand({ inventory, products, mode: 'cost' })
  const out: { month: string; ts: number; spend: number; units: number }[] = []
  const baseUnits = baseDailyDemand({ inventory, products, mode: 'units' })
  for (let m = 11; m >= 0; m--) {
    const d = new Date(anchor)
    d.setUTCDate(15)
    d.setUTCMonth(d.getUTCMonth() - m)
    const factor = seasonality(d.getTime()) * (1 + 0.04 * noise('month', m))
    out.push({
      month: d.toLocaleString('en-US', { month: 'short' }),
      ts: d.getTime(),
      spend: round(base * 30 * factor),
      units: round(baseUnits * 30 * factor),
    })
  }
  return out
}

/** Daily demand forecast for a single scope, used by the forecasting page. */
export function demandForecast(opts: { anchor: number; base: number; horizon: number; history: number; occupancy: number; increase: number; key: string }) {
  const today = Math.floor(opts.anchor / DAY) * DAY
  const points: { ts: number; historical: number | null; predicted: number | null; band: [number, number] | null }[] = []
  for (let i = opts.history; i > 0; i--) {
    const ts = today - i * DAY
    points.push({ ts, historical: round(opts.base * seasonality(ts) * (1 + 0.09 * noise(opts.key, i))), predicted: null, band: null })
  }
  points.push({ ts: today, historical: round(opts.base * seasonality(today)), predicted: round(opts.base * seasonality(today)), band: null })
  const scale = (opts.occupancy / 0.78) * (1 + opts.increase / 100)
  for (let i = 1; i <= opts.horizon; i++) {
    const ts = today + i * DAY
    const p = opts.base * seasonality(ts) * scale
    const spread = p * (0.06 + 0.01 * i ** 0.85)
    points.push({ ts, historical: null, predicted: round(p), band: [round(p - spread), round(p + spread)] })
  }
  return points
}

const round = (n: number) => Math.round(n * 100) / 100
