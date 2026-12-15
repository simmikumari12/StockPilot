import type {
  ActivityEvent,
  Anomaly,
  InventoryItem,
  Priority,
  Product,
  Property,
  RestockRequest,
  RestockStatus,
  StockReport,
  Supplier,
  User,
} from '@/types'
import { CORE_STOCK, OPTIONAL_STOCK, PRODUCTS, SUPPLIERS, productByName } from './catalog'
import { PROPERTY_IMAGES, PROPERTY_SEEDS, STAFF_SEEDS } from './people-places'
import { between, hashString, intBetween, mulberry32, shuffle } from './random'

export interface DemoData {
  anchor: number
  properties: Property[]
  products: Product[]
  suppliers: Supplier[]
  staff: User[]
  inventory: InventoryItem[]
  requests: RestockRequest[]
  reports: StockReport[]
  activity: ActivityEvent[]
  anomalies: Anomaly[]
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
const iso = (ms: number) => new Date(ms).toISOString()
const round2 = (n: number) => Math.round(n * 100) / 100

const initials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const propertyIdFor = (index: number) => `HVN-${1001 + index}`

const FIXED_BEDROOMS: Record<string, number> = {
  'Midtown Loft': 2,
  'Buckhead Retreat': 4,
  'Piedmont Suites': 3,
  'Inman Park Villa': 4,
  'Old Fourth Ward Studio': 1,
}

export function generateSeed(anchor: number): DemoData {
  const rng = mulberry32(20261215)

  const staff: User[] = STAFF_SEEDS.map((s, i) => ({
    id: `usr-${String(i + 1).padStart(2, '0')}`,
    name: s.name,
    initials: initials(s.name),
    email: `${s.name.split(' ')[0].toLowerCase()}.${s.name.split(' ')[1].toLowerCase()}@havenstay.com`,
    role: s.role,
    assignedPropertyIds: [],
    reportsSubmitted: s.role === 'Housekeeper' ? intBetween(rng, 18, 96) : s.role === 'Supervisor' ? intBetween(rng, 6, 24) : 0,
    joinedAt: iso(anchor - intBetween(rng, 60, 900) * DAY),
    status: 'active',
  }))
  const housekeepers = staff.filter((s) => s.role === 'Housekeeper')
  const supervisors = staff.filter((s) => s.role === 'Supervisor')

  const properties: Property[] = PROPERTY_SEEDS.map((seed, i) => {
    const prng = mulberry32(hashString(seed.name))
    const bedrooms = FIXED_BEDROOMS[seed.name] ?? intBetween(prng, 1, 5)
    const hk = housekeepers[i % housekeepers.length]
    const sup = supervisors[i % supervisors.length]
    const id = propertyIdFor(i)
    hk.assignedPropertyIds.push(id)
    sup.assignedPropertyIds.push(id)
    return {
      id,
      name: seed.name,
      neighborhood: seed.neighborhood,
      city: 'Atlanta, GA',
      address: `${seed.street}, Atlanta, GA`,
      bedrooms,
      bathrooms: Math.max(1, bedrooms - (prng() > 0.5 ? 1 : 0)),
      occupancy: Math.round(between(prng, 0.62, 0.95) * 100) / 100,
      image: PROPERTY_IMAGES[i % PROPERTY_IMAGES.length],
      lastInspection: iso(anchor - intBetween(prng, 1, 21) * DAY - intBetween(prng, 0, 10) * HOUR),
      assignedStaffIds: [hk.id, sup.id],
      nightlyRate: Math.round(between(prng, 110, 420) / 5) * 5,
    }
  })

  const inventory: InventoryItem[] = []
  properties.forEach((p) => {
    const prng = mulberry32(hashString(p.id))
    const optional = shuffle(prng, OPTIONAL_STOCK).slice(0, 5)
    for (const entry of [...CORE_STOCK, ...optional]) {
      const product = productByName(entry.name)
      const dailyUsage = round2(Math.max(0.05, entry.perBedroom * p.bedrooms * p.occupancy * between(prng, 0.85, 1.15)))
      const minThreshold = Math.max(2, Math.ceil(dailyUsage * between(prng, 5, 7)))
      inventory.push({
        id: `inv-${p.id}-${product.id}`,
        propertyId: p.id,
        productId: product.id,
        quantity: Math.round(minThreshold * between(prng, 1.3, 2.6)),
        minThreshold,
        dailyUsage,
        lastUpdated: iso(anchor - intBetween(prng, 2, 96) * HOUR),
      })
    }
  })

  const findItem = (propertyIndex: number, productName: string) =>
    inventory.find((it) => it.propertyId === propertyIdFor(propertyIndex) && it.productId === productByName(productName).id)!

  const override = (pi: number, name: string, quantity: number, minThreshold: number, dailyUsage: number) => {
    const it = findItem(pi, name)
    Object.assign(it, { quantity, minThreshold, dailyUsage, lastUpdated: iso(anchor - 3 * HOUR) })
  }
  override(0, 'Toilet Paper', 4, 24, 3.3)
  override(1, 'Shampoo', 3, 12, 1.43)
  override(2, 'Bath Towels', 2, 10, 2.5)
  override(3, 'Dish Soap', 0, 6, 0.6)
  // Additional criticals concentrated in the same handful of properties.
  override(0, 'Paper Towels', 1, 8, 1.1)
  override(2, 'Hand Towels', 1, 8, 1.2)
  override(3, 'Coffee Pods', 1, 6, 0.9)
  override(4, 'Bottled Water', 2, 14, 1.6)
  override(4, 'Conditioner', 0, 4, 0.35)

  const forced = new Set(
    ['inv-HVN-1001', 'inv-HVN-1002', 'inv-HVN-1003', 'inv-HVN-1004', 'inv-HVN-1005'].flatMap((prefix) =>
      inventory.filter((it) => it.id.startsWith(prefix)).map((it) => it.id),
    ),
  )
  const lowCandidates = shuffle(
    rng,
    inventory.filter((it) => !forced.has(it.id)),
  ).slice(0, 18)
  lowCandidates.forEach((it) => {
    it.quantity = Math.max(Math.ceil(it.dailyUsage * 2), Math.floor(it.minThreshold * between(rng, 0.45, 0.85)))
    if (it.quantity >= it.minThreshold) it.quantity = it.minThreshold - 1
  })

  const userName = (i: number) => staff[i].name
  const requestSpecs: { pi: number; lines: [string, number][]; status: RestockStatus; priority: Priority; daysAgo: number; by: number; source: RestockRequest['source'] }[] = [
    { pi: 1, lines: [['Shampoo', 24], ['Conditioner', 18]], status: 'pending', priority: 'urgent', daysAgo: 0.2, by: 2, source: 'auto' },
    { pi: 6, lines: [['Coffee Pods', 20], ['Bottled Water', 144]], status: 'pending', priority: 'high', daysAgo: 0.6, by: 3, source: 'report' },
    { pi: 12, lines: [['Queen Sheet Set', 12], ['Pillowcases', 16]], status: 'pending', priority: 'normal', daysAgo: 1.1, by: 5, source: 'manual' },
    { pi: 10, lines: [['Laundry Detergent', 12], ['Dryer Sheets', 12]], status: 'pending', priority: 'normal', daysAgo: 1.4, by: 4, source: 'auto' },
    { pi: 7, lines: [['Bath Towels', 30], ['Hand Towels', 30]], status: 'pending', priority: 'high', daysAgo: 1.8, by: 7, source: 'report' },
    { pi: 14, lines: [['Paper Towels', 24], ['Trash Bags', 6]], status: 'pending', priority: 'normal', daysAgo: 2.2, by: 9, source: 'auto' },
    { pi: 13, lines: [['All-Purpose Cleaner', 16], ['Disinfecting Wipes', 16]], status: 'pending', priority: 'low', daysAgo: 2.6, by: 10, source: 'manual' },
    { pi: 30, lines: [['King Sheet Set', 8], ['Duvet Cover', 6]], status: 'pending', priority: 'normal', daysAgo: 3.1, by: 11, source: 'manual' },
    { pi: 5, lines: [['Dishwasher Pods', 20], ['Dish Soap', 16]], status: 'approved', priority: 'high', daysAgo: 1.2, by: 2, source: 'auto' },
    { pi: 8, lines: [['Toilet Paper', 72], ['Facial Tissues', 12]], status: 'approved', priority: 'normal', daysAgo: 1.9, by: 13, source: 'report' },
    { pi: 20, lines: [['Welcome Snack Kit', 40], ['Tea Assortment', 12]], status: 'approved', priority: 'normal', daysAgo: 2.4, by: 5, source: 'manual' },
    { pi: 26, lines: [['Body Wash', 18], ['Hand Soap', 12]], status: 'approved', priority: 'low', daysAgo: 3.3, by: 15, source: 'auto' },
    { pi: 9, lines: [['Bath Towels', 20]], status: 'ordered', priority: 'high', daysAgo: 2.8, by: 3, source: 'report' },
    { pi: 11, lines: [['Coffee Pods', 10]], status: 'ordered', priority: 'normal', daysAgo: 3.5, by: 16, source: 'auto' },
    { pi: 19, lines: [['Queen Sheet Set', 6]], status: 'in_transit', priority: 'normal', daysAgo: 4.2, by: 18, source: 'manual' },
    { pi: 21, lines: [['Bottled Water', 120], ['Toilet Paper', 48]], status: 'in_transit', priority: 'high', daysAgo: 4.8, by: 19, source: 'auto' },
    { pi: 38, lines: [['HVAC Air Filters', 6]], status: 'in_transit', priority: 'low', daysAgo: 6.1, by: 6, source: 'manual' },
    { pi: 0, lines: [['Shampoo', 18], ['Body Wash', 12]], status: 'delivered', priority: 'normal', daysAgo: 8, by: 1, source: 'report' },
    { pi: 2, lines: [['Queen Sheet Set', 8]], status: 'delivered', priority: 'normal', daysAgo: 9, by: 3, source: 'auto' },
    { pi: 15, lines: [['Trash Bags', 8], ['Sponges', 10]], status: 'delivered', priority: 'low', daysAgo: 10, by: 21, source: 'auto' },
    { pi: 3, lines: [['Laundry Detergent', 6]], status: 'delivered', priority: 'normal', daysAgo: 12, by: 4, source: 'report' },
    { pi: 22, lines: [['Coffee Pods', 16], ['Tea Assortment', 8]], status: 'delivered', priority: 'normal', daysAgo: 13, by: 22, source: 'manual' },
    { pi: 17, lines: [['Toilet Paper', 60]], status: 'delivered', priority: 'high', daysAgo: 15, by: 14, source: 'report' },
    { pi: 24, lines: [['Bath Towels', 24], ['Washcloths', 24]], status: 'delivered', priority: 'normal', daysAgo: 18, by: 23, source: 'auto' },
    { pi: 33, lines: [['LED Light Bulbs', 12], ['AA Batteries', 4]], status: 'delivered', priority: 'low', daysAgo: 21, by: 12, source: 'manual' },
    { pi: 27, lines: [['Guest Slippers', 30]], status: 'rejected', priority: 'low', daysAgo: 5, by: 8, source: 'manual' },
  ]

  const requests: RestockRequest[] = requestSpecs.map((spec, i) => {
    const lines = spec.lines.map(([name, quantity]) => {
      const product = productByName(name)
      return { productId: product.id, quantity, unitCost: product.unitCost }
    })
    const supplierId = productByName(spec.lines[0][0]).supplierId
    const supplier = SUPPLIERS.find((s) => s.id === supplierId)!
    const created = anchor - spec.daysAgo * DAY
    const num = 2051 - i
    const advanced = ['ordered', 'in_transit', 'delivered'].includes(spec.status)
    return {
      id: `RR-${num}`,
      propertyId: propertyIdFor(spec.pi),
      lines,
      priority: spec.priority,
      status: spec.status,
      requestedBy: userName(spec.by),
      supplierId,
      createdAt: iso(created),
      expectedDelivery: iso(created + (supplier.leadTimeDays + 0.5) * DAY),
      aiRecommendation: aiRecommendationFor(spec.priority, supplier),
      source: spec.source,
      poNumber: advanced ? `PO-${7800 + (60 - i)}` : undefined,
      rejectionReason: spec.status === 'rejected' ? 'Guest slippers are seasonal — revisit in March.' : undefined,
      deliveredAt: spec.status === 'delivered' ? iso(created + supplier.leadTimeDays * DAY) : undefined,
      inventoryApplied: spec.status === 'delivered',
    }
  })

  const reportSpecs: { pi: number; by: number; method: StockReport['method']; hoursAgo: number; transcript: string; items: [string, StockReport['items'][number]['kind'], number | null][] }[] = [
    { pi: 6, by: 3, method: 'voice', hoursAgo: 14, transcript: 'We have one box of coffee pods left and only six bottles of water.', items: [['Coffee Pods', 'remaining', 1], ['Bottled Water', 'remaining', 6]] },
    { pi: 7, by: 7, method: 'voice', hoursAgo: 43, transcript: 'Bath towels are down to three and we need ten more hand towels.', items: [['Bath Towels', 'remaining', 3], ['Hand Towels', 'requested', 10]] },
    { pi: 8, by: 13, method: 'typed', hoursAgo: 46, transcript: 'TP running low, maybe 8 rolls. Tissues out.', items: [['Toilet Paper', 'remaining', 8], ['Facial Tissues', 'out', 0]] },
    { pi: 2, by: 3, method: 'manual', hoursAgo: 52, transcript: '', items: [['Bath Towels', 'remaining', 2], ['Hand Towels', 'remaining', 1]] },
    { pi: 0, by: 1, method: 'voice', hoursAgo: 70, transcript: 'Shampoo and body wash are fine. Paper towels are almost gone, one roll left.', items: [['Paper Towels', 'remaining', 1]] },
    { pi: 3, by: 4, method: 'voice', hoursAgo: 75, transcript: 'We are out of dish soap and there is one box of coffee pods.', items: [['Dish Soap', 'out', 0], ['Coffee Pods', 'remaining', 1]] },
    { pi: 14, by: 9, method: 'typed', hoursAgo: 96, transcript: 'Need 24 more paper towels and some trash bags.', items: [['Paper Towels', 'requested', 24], ['Trash Bags', 'unknown', null]] },
    { pi: 17, by: 14, method: 'manual', hoursAgo: 120, transcript: '', items: [['Toilet Paper', 'remaining', 10], ['Shampoo', 'remaining', 4]] },
    { pi: 4, by: 5, method: 'voice', hoursAgo: 150, transcript: 'Conditioner is out. Two bottles of water left.', items: [['Conditioner', 'out', 0], ['Bottled Water', 'remaining', 2]] },
    { pi: 24, by: 23, method: 'typed', hoursAgo: 190, transcript: 'Please send 24 bath towels and 24 washcloths.', items: [['Bath Towels', 'requested', 24], ['Washcloths', 'requested', 24]] },
  ]

  const reports: StockReport[] = reportSpecs.map((spec, i) => ({
    id: `SR-${3120 - i}`,
    propertyId: propertyIdFor(spec.pi),
    submittedBy: userName(spec.by),
    method: spec.method,
    source: 'qr',
    transcript: spec.transcript,
    items: spec.items.map(([name, kind, quantity], j) => {
      const product = productByName(name)
      return {
        id: `ext-${i}-${j}`,
        productId: product.id,
        name: product.name,
        kind,
        quantity,
        unit: quantity === 1 ? product.unit : product.unitPlural,
        confidence: 0.92,
      }
    }),
    notes: '',
    createdAt: iso(anchor - spec.hoursAgo * HOUR),
    restockRequestIds: [],
  }))

  const pname = (i: number) => properties[i].name
  const activitySpecs: [ActivityEvent['type'], number, string, number, number?, string?, number?, number?][] = [
    ['report', 1, 'submitted a voice inventory report', 0.4, 6],
    ['approval', 2, 'approved a $240 restocking request', 1.1, 5],
    ['anomaly', -1, 'detected unusual cleaning supply consumption', 2.3, 0, 'All-Purpose Cleaner'],
    ['inventory', 3, 'updated inventory', 3.4, 0, 'Toilet Paper', 9, 4],
    ['request', -1, 'created an automatic restocking request', 4.8, 1, 'Shampoo'],
    ['report', 7, 'submitted a voice inventory report', 43, 7],
    ['delivery', 9, 'marked an order as delivered', 50, 2, 'Queen Sheet Set', 3, 11],
    ['order', 9, 'placed purchase order PO-7848', 60, 9, 'Bath Towels'],
    ['report', 13, 'submitted a typed inventory report', 46, 8],
    ['inventory', 4, 'recorded consumption', 72, 3, 'Dish Soap', 2, 0],
    ['anomaly', -1, 'flagged repeated missing reports', 80, 23],
    ['approval', 2, 'approved a $166 restocking request', 82, 20],
    ['team', 0, 'invited Ben Okafor to the workspace', 110, undefined],
    ['rejection', 0, 'rejected a request for guest slippers', 120, 27, 'Guest Slippers'],
    ['delivery', 17, 'confirmed delivery of 60 rolls', 130, 17, 'Toilet Paper', 6, 66],
    ['settings', 0, 'updated the critical stock threshold', 160, undefined],
  ]
  const activity: ActivityEvent[] = activitySpecs.map(([type, by, message, hoursAgo, pi, product, before, after], i) => ({
    id: `act-seed-${i}`,
    type,
    actor: by === -1 ? 'StockPilot' : userName(by),
    message,
    propertyId: pi !== undefined ? propertyIdFor(pi) : undefined,
    productId: product ? productByName(product).id : undefined,
    before,
    after,
    timestamp: iso(anchor - hoursAgo * HOUR),
  }))

  const anomalySpecs: [string, Anomaly['severity'], number, string, number, number, string, number, string][] = [
    ['Sudden increase in cleaning supplies', 'warning', 0, 'All-Purpose Cleaner', 4.2, 5.6, 'bottles / wk', 2, 'Compare cleaning logs with the turnover schedule; confirm no supplies were moved to another unit.'],
    ['Unusually high towel consumption', 'critical', 2, 'Bath Towels', 11, 17.5, 'towels / wk', 5, 'Check laundry vendor pickups and look for towels left in guest checkout bags.'],
    ['Repeated missing inventory reports', 'warning', 23, 'Toilet Paper', 3, 0, 'reports / wk', 9, 'Confirm the QR label is still posted and remind the assigned housekeeper.'],
    ['Unexpected stock adjustment', 'critical', 1, 'Bottled Water', 48, 12, 'units on hand', 1, 'Review the manual adjustment on record and confirm with the on-site supervisor.'],
    ['Abnormal purchasing pattern', 'warning', 6, 'Coffee Pods', 62, 148, 'USD / mo', 6, 'Three orders were placed in 10 days. Consolidate future orders with the weekly batch.'],
    ['Dish soap usage above forecast', 'info', 3, 'Dish Soap', 0.6, 1.1, 'bottles / day', 3, 'Higher occupancy may explain this. Monitor for another week before acting.'],
    ['Guest slipper depletion trend', 'info', 12, 'Guest Slippers', 7, 9, 'pairs / wk', 12, 'Seasonal guest mix may be driving this. No action needed yet.'],
  ]
  const anomalies: Anomaly[] = anomalySpecs.map(([title, severity, pi, product, expected, actual, unit, daysAgo, suggestion], i) => ({
    id: `ANM-${410 + i}`,
    title,
    severity,
    propertyId: propertyIdFor(pi),
    productId: productByName(product).id,
    expected,
    actual,
    unit,
    detectedAt: iso(anchor - daysAgo * DAY + 3 * HOUR),
    status: i === 5 ? 'acknowledged' : 'open',
    suggestion,
  }))

  // mark some named properties' report history for realism
  void pname

  return {
    anchor,
    properties,
    products: PRODUCTS,
    suppliers: SUPPLIERS,
    staff,
    inventory,
    requests,
    reports,
    activity,
    anomalies,
  }
}

export function aiRecommendationFor(priority: Priority, supplier: Supplier) {
  if (priority === 'urgent') return `Approve now — stock runs out before ${supplier.name}'s ${supplier.leadTimeDays}-day lead time.`
  if (priority === 'high') return `Approve today to keep a 2-day safety buffer with ${supplier.name}.`
  if (priority === 'low') return 'Can be batched with next week’s consolidated order to save on delivery.'
  return `Quantities match 14-day forecast. ${supplier.name} is on time ${Math.round(supplier.onTimeRate * 100)}% of orders.`
}
