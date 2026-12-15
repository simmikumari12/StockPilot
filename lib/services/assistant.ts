import type { Anomaly, InventoryItem, Product, Property, RestockRequest, Supplier } from '@/types'
import { daysRemaining, portfolioMetrics, stockStatus, suggestedOrder } from './metrics'
import { groupBreakdown } from './analytics'

/** Interface that a future LLM-backed implementation (e.g. FastAPI + tool calls) should satisfy. */
export interface AssistantService {
  respond(prompt: string, ctx: AssistantContext): Promise<AssistantResponse>
}

export interface AssistantContext {
  anchor: number
  properties: Property[]
  products: Product[]
  inventory: InventoryItem[]
  requests: RestockRequest[]
  suppliers: Supplier[]
  anomalies: Anomaly[]
}

export interface PlanLine {
  propertyId: string
  productId: string
  quantity: number
  unitCost: number
}

export type AssistantBlock =
  | { type: 'properties'; propertyIds: string[] }
  | { type: 'items'; title: string; itemIds: string[] }
  | { type: 'bars'; title: string; data: { label: string; value: number; secondary?: number }[]; format: 'currency' | 'number' | 'days' }
  | { type: 'plan'; title: string; lines: PlanLine[] }
  | { type: 'compare'; propertyIds: [string, string] }
  | { type: 'anomalies'; anomalyIds: string[] }

export interface AssistantResponse {
  text: string
  blocks: AssistantBlock[]
  followUps: string[]
}

export const SUGGESTED_PROMPTS = [
  'Which properties need immediate attention?',
  'What will run out in the next seven days?',
  'Why did cleaning costs increase this month?',
  'Create a restocking plan under $500.',
  'Compare Midtown Loft and Buckhead Retreat.',
  'Show unusual inventory consumption.',
  'Which suppliers have the longest delivery times?',
]

const words = (n: number) => ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n] ?? String(n)

export function buildResponse(prompt: string, ctx: AssistantContext): AssistantResponse {
  const q = prompt.toLowerCase()
  const productMap = new Map(ctx.products.map((p) => [p.id, p]))
  const metrics = portfolioMetrics(ctx.properties, ctx.inventory, ctx.products, ctx.requests)

  if (!ctx.properties.length && !ctx.inventory.length)
    return { text: 'Your workspace is ready, but it does not have any properties or inventory records yet.', blocks: [], followUps: ['Add a property to get started.'] }

  if (/compare/.test(q)) {
    const named = ctx.properties.filter((p) => q.includes(p.name.toLowerCase()))
    const pair = named.length >= 2 ? named.slice(0, 2) : ctx.properties.slice(0, 2)
    if (pair.length < 2) return { text: 'Add at least two properties to compare portfolio health.', blocks: [], followUps: ['Which properties need immediate attention?'] }
    const [a, b] = pair.map((p) => metrics.healths.find((h) => h.property.id === p.id))
    if (!a || !b) return { text: 'Those properties are no longer available in this workspace.', blocks: [], followUps: ['Which properties need immediate attention?'] }
    return {
      text: `${a.property.name} holds ${a.items.length} tracked items worth $${a.value.toFixed(0)} with ${a.counts.low + a.counts.critical + a.counts.out} below threshold. ${b.property.name} holds ${b.items.length} items worth $${b.value.toFixed(0)} with ${b.counts.low + b.counts.critical + b.counts.out} below threshold.`,
      blocks: [{ type: 'compare', propertyIds: [a.property.id, b.property.id] }],
      followUps: ['Create a restocking plan under $500.', 'Which properties need immediate attention?'],
    }
  }

  if (/run out|next seven|7 days|next week|stockout/.test(q)) {
    const soon = ctx.inventory
      .filter((i) => daysRemaining(i) <= 7)
      .sort((x, y) => daysRemaining(x) - daysRemaining(y))
    const props = new Set(soon.map((i) => i.propertyId))
    return {
      text: `${soon.length} inventory records across ${props.size} properties are projected to run out within seven days at current consumption rates.`,
      blocks: [
        { type: 'items', title: 'Projected to deplete within 7 days', itemIds: soon.slice(0, 12).map((i) => i.id) },
        {
          type: 'plan',
          title: 'Suggested replenishment',
          lines: soon.filter((i) => productMap.has(i.productId)).slice(0, 8).map((i) => ({ propertyId: i.propertyId, productId: i.productId, quantity: suggestedOrder(i) || i.minThreshold, unitCost: productMap.get(i.productId)!.unitCost })),
        },
      ],
      followUps: ['Which properties need immediate attention?', 'Which suppliers have the longest delivery times?'],
    }
  }

  if (/cleaning|cost.*increase|increase.*cost/.test(q)) {
    const groups = groupBreakdown(ctx.anchor, ctx.inventory, ctx.products, 'cost')
    const cleaning = groups.find((g) => g.group === 'Cleaning supplies') ?? { current: 0, prior: 0, change: 0, group: 'Cleaning supplies' }
    const related = ctx.anomalies.filter((a) => productMap.get(a.productId)?.group === 'Cleaning supplies' || /clean/i.test(a.title))
    return {
      text: `Cleaning supply spend is $${cleaning.current.toFixed(0)} over the last 30 days, ${cleaning.change >= 0 ? 'up' : 'down'} ${Math.abs(cleaning.change).toFixed(1)}% month over month. Most of the change traces to higher seasonal occupancy and one flagged spike in all-purpose cleaner usage.`,
      blocks: [
        { type: 'bars', title: '30-day spend by category', data: groups.map((g) => ({ label: g.group, value: g.current, secondary: g.prior })), format: 'currency' },
        ...(related.length ? [{ type: 'anomalies' as const, anomalyIds: related.map((a) => a.id) }] : []),
      ],
      followUps: ['Show unusual inventory consumption.', 'Compare Midtown Loft and Buckhead Retreat.'],
    }
  }

  if (/plan|under \$?\d+|budget/.test(q)) {
    const budget = Number(q.match(/\$?\s?(\d{2,5})/)?.[1] ?? 500)
    const ranked = ctx.inventory
      .map((i) => ({ i, status: stockStatus(i) }))
      .filter((x) => x.status !== 'healthy')
      .sort((x, y) => daysRemaining(x.i) - daysRemaining(y.i))
    const lines: PlanLine[] = []
    let total = 0
    for (const { i } of ranked) {
      const product = productMap.get(i.productId)
      if (!product) continue
      const qty = suggestedOrder(i) || i.minThreshold
      const cost = qty * product.unitCost
      if (total + cost > budget) continue
      total += cost
      lines.push({ propertyId: i.propertyId, productId: i.productId, quantity: qty, unitCost: product.unitCost })
    }
    return {
      text: `This plan covers ${lines.length} of the most urgent low-stock records for $${total.toFixed(2)}, staying under your $${budget} budget. Items are prioritized by days of stock remaining.`,
      blocks: [{ type: 'plan', title: `Restocking plan under $${budget}`, lines }],
      followUps: ['What will run out in the next seven days?', 'Which suppliers have the longest delivery times?'],
    }
  }

  if (/unusual|anomal|spike/.test(q)) {
    const open = ctx.anomalies.filter((a) => a.status !== 'resolved')
    return {
      text: `${words(open.length)} open anomalies are flagged. ${open.filter((a) => a.severity === 'critical').length} are critical and warrant investigation today.`,
      blocks: [{ type: 'anomalies', anomalyIds: open.map((a) => a.id) }],
      followUps: ['Why did cleaning costs increase this month?', 'Which properties need immediate attention?'],
    }
  }

  if (/supplier|delivery time|lead time/.test(q)) {
    const sorted = [...ctx.suppliers].sort((a, b) => b.leadTimeDays - a.leadTimeDays)
    if (!sorted.length) return { text: 'No suppliers are available in this workspace yet.', blocks: [], followUps: ['Add a supplier to compare lead times.'] }
    return {
      text: `${sorted[0].name} has the longest lead time at ${sorted[0].leadTimeDays} days with a ${Math.round(sorted[0].onTimeRate * 100)}% on-time rate. Consider ordering from it earlier or shifting compatible items to faster suppliers.`,
      blocks: [{ type: 'bars', title: 'Average lead time by supplier', data: sorted.map((s) => ({ label: s.name, value: s.leadTimeDays })), format: 'days' }],
      followUps: ['Create a restocking plan under $500.', 'What will run out in the next seven days?'],
    }
  }

  const attention = metrics.healths
    .filter((h) => h.health !== 'healthy')
    .sort((a, b) => b.counts.out * 3 + b.counts.critical * 2 + b.counts.low - (a.counts.out * 3 + a.counts.critical * 2 + a.counts.low))
  const critical = attention.filter((h) => h.health === 'critical')
  const items = attention.slice(0, 8).flatMap((h) => h.items.filter((i) => stockStatus(i) !== 'healthy'))
  return {
    text: `${words(Math.min(attention.length, 8))} properties require replenishment within the next five days. ${words(critical.length)} are currently at critical stock levels.`,
    blocks: [
      { type: 'properties', propertyIds: attention.slice(0, 8).map((h) => h.property.id) },
      {
        type: 'plan',
        title: 'Recommended products',
        lines: items
          .sort((a, b) => daysRemaining(a) - daysRemaining(b))
          .slice(0, 10)
          .filter((i) => productMap.has(i.productId))
          .map((i) => ({ propertyId: i.propertyId, productId: i.productId, quantity: suggestedOrder(i) || i.minThreshold, unitCost: productMap.get(i.productId)!.unitCost })),
      },
    ],
    followUps: ['What will run out in the next seven days?', 'Create a restocking plan under $500.'],
  }
}

export const mockAssistantService: AssistantService = {
  async respond(prompt, ctx) {
    await new Promise((r) => setTimeout(r, 700))
    return buildResponse(prompt, ctx)
  },
}
