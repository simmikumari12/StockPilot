import type { InventoryItem, Product, Property, RestockRequest, StockStatus } from '@/types'

export const STATUS_LABEL: Record<StockStatus, string> = {
  healthy: 'Healthy',
  low: 'Low stock',
  critical: 'Critical',
  out: 'Out of stock',
}

export function daysRemaining(item: Pick<InventoryItem, 'quantity' | 'dailyUsage'>) {
  if (item.dailyUsage <= 0) return Infinity
  return item.quantity / item.dailyUsage
}

export function stockStatus(item: Pick<InventoryItem, 'quantity' | 'minThreshold' | 'dailyUsage'>, criticalRatio = 0.2): StockStatus {
  if (item.quantity <= 0) return 'out'
  if (item.quantity / item.minThreshold <= criticalRatio || daysRemaining(item) <= 1.5) return 'critical'
  if (item.quantity < item.minThreshold) return 'low'
  return 'healthy'
}

export function suggestedOrder(item: Pick<InventoryItem, 'quantity' | 'minThreshold' | 'dailyUsage'>) {
  const target = Math.max(item.minThreshold * 2, Math.ceil(item.dailyUsage * 14))
  const needed = Math.max(0, target - item.quantity)
  if (needed === 0) return 0
  const step = needed >= 6 ? 6 : 1
  return Math.ceil(needed / step) * step
}

export const requestTotal = (r: Pick<RestockRequest, 'lines'>) => r.lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0)

export const itemValue = (item: InventoryItem, product?: Product) => (product ? item.quantity * product.unitCost : 0)

export const STATUS_RANK: Record<StockStatus, number> = { out: 0, critical: 1, low: 2, healthy: 3 }

export interface PropertyHealth {
  property: Property
  items: InventoryItem[]
  value: number
  counts: Record<StockStatus, number>
  health: 'healthy' | 'attention' | 'critical'
  score: number
}

export function propertyHealth(property: Property, inventory: InventoryItem[], productMap: Map<string, Product>, criticalRatio = 0.2): PropertyHealth {
  const items = inventory.filter((i) => i.propertyId === property.id)
  const counts: Record<StockStatus, number> = { healthy: 0, low: 0, critical: 0, out: 0 }
  let value = 0
  for (const it of items) {
    counts[stockStatus(it, criticalRatio)]++
    value += it.quantity * (productMap.get(it.productId)?.unitCost ?? 0)
  }
  const health = counts.critical + counts.out > 0 ? 'critical' : counts.low > 0 ? 'attention' : 'healthy'
  const score = items.length ? Math.round((counts.healthy / items.length) * 100) : 100
  return { property, items, value, counts, health, score }
}

export function portfolioMetrics(
  properties: Property[],
  inventory: InventoryItem[],
  products: Product[],
  requests: RestockRequest[],
  criticalRatio = 0.2,
) {
  const productMap = new Map(products.map((p) => [p.id, p]))
  const counts: Record<StockStatus, number> = { healthy: 0, low: 0, critical: 0, out: 0 }
  let totalValue = 0
  for (const it of inventory) {
    counts[stockStatus(it, criticalRatio)]++
    totalValue += it.quantity * (productMap.get(it.productId)?.unitCost ?? 0)
  }
  const healths = properties.map((p) => propertyHealth(p, inventory, productMap, criticalRatio))
  const open = requests.filter((r) => r.status === 'pending' || r.status === 'approved')
  return {
    totalValue,
    counts,
    totalItems: inventory.length,
    lowStockCount: counts.low + counts.critical + counts.out,
    criticalCount: counts.critical + counts.out,
    propertiesHealthy: healths.filter((h) => h.health !== 'critical').length,
    propertyHealthBuckets: {
      healthy: healths.filter((h) => h.health === 'healthy').length,
      attention: healths.filter((h) => h.health === 'attention').length,
      critical: healths.filter((h) => h.health === 'critical').length,
    },
    pendingCount: open.length,
    pendingCost: open.reduce((s, r) => s + requestTotal(r), 0),
    healths,
  }
}
