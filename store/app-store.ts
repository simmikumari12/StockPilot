'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  ActivityEvent,
  Anomaly,
  AnomalyStatus,
  ExtractedItem,
  InventoryItem,
  Priority,
  Property,
  RestockLine,
  RestockRequest,
  Settings,
  StockReport,
  User,
} from '@/types'
import { aiRecommendationFor, generateSeed, type DemoData } from '@/lib/mock-data/seed'
import { stockStatus, suggestedOrder } from '@/lib/services/metrics'
import { isCloudMode } from '@/lib/supabase/config'

export const CURRENT_USER = 'Simmi Kumari'

const DEFAULT_SETTINGS: Settings = {
  orgName: 'Havenstay Properties',
  defaultCriticalRatio: 0.2,
  forecastHorizon: 14,
  forecastModel: 'XGBoost',
  autoRestock: true,
  autoApproveUnder: 150,
  consolidateOrders: true,
  notifyCritical: true,
  notifyReports: true,
  notifyDigest: false,
  publicBaseUrl: '',
}

const EMPTY: DemoData = {
  anchor: 0,
  properties: [],
  products: [],
  suppliers: [],
  staff: [],
  inventory: [],
  requests: [],
  reports: [],
  activity: [],
  anomalies: [],
}

export const STORE_STORAGE_KEY = 'stockpilot-demo-v1'

export type WorkspaceMembership = { organizationId: string; organizationName: string; role: string }
export type AuthIdentity = { userId: string; email: string; fullName: string; avatarUrl: string | null; organizationId: string | null; role: string | null; memberships: WorkspaceMembership[] }
export type AuthStatus = 'checking' | 'unauthenticated' | 'authenticated_no_organization' | 'loading_workspace' | 'ready' | 'error'

function hasUsableDemoData(state: Partial<DemoData>) {
  return (
    Number.isFinite(state.anchor) &&
    Array.isArray(state.properties) &&
    state.properties.length > 0 &&
    Array.isArray(state.products) &&
    state.products.length > 0 &&
    Array.isArray(state.suppliers) &&
    state.suppliers.length > 0 &&
    Array.isArray(state.inventory) &&
    state.inventory.length > 0
  )
}

let counter = 0
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`
const now = () => new Date().toISOString()
const DAY = 86_400_000

export interface SubmitReportInput {
  propertyId: string
  submittedBy: string
  method: StockReport['method']
  transcript: string
  items: ExtractedItem[]
  notes: string
}

interface AppState extends DemoData {
  settings: Settings
  ready: boolean
  bootError: string | null
  authIdentity: AuthIdentity | null
  authStatus: AuthStatus
  notificationsSeenAt: string
  init: () => void
  retryInit: () => void
  setBootError: (message: string | null) => void
  setAuthStatus: (status: AuthStatus) => void
  hydrateCloud: (data: Partial<DemoData>, settings: Settings, identity?: AuthIdentity | null) => void
  clearWorkspace: () => void
  resetDemo: () => void
  log: (e: Omit<ActivityEvent, 'id' | 'timestamp'>) => void
  markNotificationsSeen: () => void
  updateSettings: (patch: Partial<Settings>) => void

  setQuantity: (itemId: string, quantity: number, reason: string) => void
  updateThreshold: (itemId: string, minThreshold: number) => void
  addInventoryItem: (input: { propertyId: string; productId: string; quantity: number; minThreshold: number }) => string | null
  addProperty: (input: Pick<Property, 'name' | 'neighborhood' | 'address' | 'bedrooms' | 'bathrooms'>) => string

  createRequest: (input: { propertyId: string; lines: RestockLine[]; priority?: Priority; source: RestockRequest['source']; reportId?: string; requestedBy?: string }) => string
  approveRequest: (id: string) => void
  rejectRequest: (id: string, reason: string) => void
  updateRequestLines: (id: string, lines: RestockLine[]) => void
  changeSupplier: (id: string, supplierId: string) => void
  markOrdered: (id: string) => void
  markInTransit: (id: string) => void
  markDelivered: (id: string) => void
  combineRequests: (ids: string[]) => string | null

  submitReport: (input: SubmitReportInput) => { report: StockReport; updated: number; requestIds: string[] }
  setAnomalyStatus: (id: string, status: AnomalyStatus) => void
  inviteMember: (input: { name: string; email: string; role: User['role'] }) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      settings: DEFAULT_SETTINGS,
      ready: false,
      bootError: null,
      authIdentity: null,
      authStatus: 'checking',
      notificationsSeenAt: new Date(0).toISOString(),

      init: () => {
        const current = get()
        const anchor = current.anchor || Math.floor(Date.now() / 3_600_000) * 3_600_000
        if (!hasUsableDemoData(current)) {
          const seed = generateSeed(anchor)
          set({
            ...seed,
            settings: current.settings ?? DEFAULT_SETTINGS,
            notificationsSeenAt: current.notificationsSeenAt || new Date(anchor - 6 * 3_600_000).toISOString(),
          })
        }
        set({ ready: true, authStatus: 'ready', bootError: null })
      },

      retryInit: () => {
        if(isCloudMode()){window.location.reload();return}
        set({ ready: false, bootError: null })
        try {
          get().init()
        } catch {
          set({ ready: false, bootError: 'StockPilot could not initialize its local workspace.' })
        }
      },

      setBootError: (message) => set({ bootError: message, ready: message ? false : get().ready }),
      setAuthStatus: (authStatus) => set({ authStatus }),

      hydrateCloud: (data, settings, identity = get().authIdentity) => set({ ...data, settings, authIdentity: identity, authStatus: identity?.organizationId ? 'ready' : 'authenticated_no_organization', ready: true, bootError: null }),

      clearWorkspace: () => set({ ...EMPTY, settings: DEFAULT_SETTINGS, authIdentity: null, authStatus: 'unauthenticated', ready: false, bootError: null, notificationsSeenAt: new Date(0).toISOString() }),

      resetDemo: () => {
        const anchor = Math.floor(Date.now() / 3_600_000) * 3_600_000
        set({ ...generateSeed(anchor), settings: DEFAULT_SETTINGS, notificationsSeenAt: new Date(anchor - 6 * 3_600_000).toISOString(), ready: true, authStatus: 'ready', bootError: null })
      },

      log: (e) => set((s) => ({ activity: [{ ...e, id: uid('act'), timestamp: now() }, ...s.activity].slice(0, 400) })),

      markNotificationsSeen: () => set({ notificationsSeenAt: now() }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      setQuantity: (itemId, quantity, reason) => {
        const item = get().inventory.find((i) => i.id === itemId)
        if (!item) return
        const next = Math.max(0, Math.round(quantity))
        set((s) => ({ inventory: s.inventory.map((i) => (i.id === itemId ? { ...i, quantity: next, lastUpdated: now() } : i)) }))
        get().log({ type: 'inventory', actor: CURRENT_USER, message: reason, propertyId: item.propertyId, productId: item.productId, before: item.quantity, after: next })
      },

      updateThreshold: (itemId, minThreshold) => {
        const item = get().inventory.find((i) => i.id === itemId)
        if (!item) return
        set((s) => ({ inventory: s.inventory.map((i) => (i.id === itemId ? { ...i, minThreshold: Math.max(1, Math.round(minThreshold)) } : i)) }))
        get().log({ type: 'inventory', actor: CURRENT_USER, message: `changed minimum threshold to ${minThreshold}`, propertyId: item.propertyId, productId: item.productId, before: item.minThreshold, after: minThreshold })
      },

      addInventoryItem: ({ propertyId, productId, quantity, minThreshold }) => {
        if (get().inventory.some((i) => i.propertyId === propertyId && i.productId === productId)) return null
        const property = get().properties.find((p) => p.id === propertyId)
        const id = `inv-${propertyId}-${productId}`
        const item: InventoryItem = {
          id,
          propertyId,
          productId,
          quantity,
          minThreshold,
          dailyUsage: Math.max(0.1, Math.round((minThreshold / 6) * 100) / 100),
          lastUpdated: now(),
        }
        set((s) => ({ inventory: [item, ...s.inventory] }))
        get().log({ type: 'inventory', actor: CURRENT_USER, message: `added a new inventory item at ${property?.name ?? propertyId}`, propertyId, productId, before: 0, after: quantity })
        return id
      },

      addProperty: (input) => {
        const id = `HVN-${1001 + get().properties.length}`
        const property: Property = {
          ...input,
          id,
          city: 'Atlanta, GA',
          occupancy: 0.7,
          image: `/images/properties/p${(get().properties.length % 8) + 1}.png`,
          lastInspection: now(),
          assignedStaffIds: ['usr-01'],
          nightlyRate: 180,
        }
        set((s) => ({ properties: [...s.properties, property] }))
        get().log({ type: 'inventory', actor: CURRENT_USER, message: `added property ${input.name}`, propertyId: id })
        return id
      },

      createRequest: ({ propertyId, lines, priority, source, reportId, requestedBy }) => {
        const { products, suppliers, requests } = get()
        const supplierCounts = new Map<string, number>()
        lines.forEach((l) => {
          const sid = products.find((p) => p.id === l.productId)?.supplierId
          if (sid) supplierCounts.set(sid, (supplierCounts.get(sid) ?? 0) + 1)
        })
        if (!lines.length) return ''
        const supplierId = [...supplierCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? suppliers[0]?.id ?? ''
        const supplier = suppliers.find((s) => s.id === supplierId) ?? { id: '', name: 'Unassigned supplier', leadTimeDays: 0, onTimeRate: 0, rating: 0, contactName: '', email: '', phone: '', categories: [], website: '' }
        const maxNum = Math.max(2051, ...requests.map((r) => Number(r.id.split('-')[1]) || 0))
        const id = `RR-${maxNum + 1}`
        const p = priority ?? 'normal'
        const req: RestockRequest = {
          id,
          propertyId,
          lines,
          priority: p,
          status: 'pending',
          requestedBy: requestedBy ?? CURRENT_USER,
          supplierId,
          createdAt: now(),
          expectedDelivery: new Date(Date.now() + supplier.leadTimeDays * DAY).toISOString(),
          aiRecommendation: aiRecommendationFor(p, supplier),
          source,
          reportId,
          inventoryApplied: false,
        }
        set((s) => ({ requests: [req, ...s.requests] }))
        get().log({ type: 'request', actor: requestedBy ?? CURRENT_USER, message: `created restocking request ${id}`, propertyId })
        return id
      },

      approveRequest: (id) => {
        const r = get().requests.find((x) => x.id === id)
        if (!r || r.status !== 'pending') return
        set((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, status: 'approved' } : x)) }))
        get().log({ type: 'approval', actor: CURRENT_USER, message: `approved restocking request ${id}`, propertyId: r.propertyId })
      },

      rejectRequest: (id, reason) => {
        const r = get().requests.find((x) => x.id === id)
        if (!r) return
        set((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, status: 'rejected', rejectionReason: reason } : x)) }))
        get().log({ type: 'rejection', actor: CURRENT_USER, message: `rejected ${id}: ${reason}`, propertyId: r.propertyId })
      },

      updateRequestLines: (id, lines) => {
        set((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, lines: lines.filter((l) => l.quantity > 0) } : x)) }))
        const r = get().requests.find((x) => x.id === id)
        get().log({ type: 'request', actor: CURRENT_USER, message: `edited quantities on ${id}`, propertyId: r?.propertyId })
      },

      changeSupplier: (id, supplierId) => {
        const supplier = get().suppliers.find((s) => s.id === supplierId)
        if (!supplier) return
        set((s) => ({
          requests: s.requests.map((x) =>
            x.id === id
              ? { ...x, supplierId, expectedDelivery: new Date(Date.now() + supplier.leadTimeDays * DAY).toISOString(), aiRecommendation: aiRecommendationFor(x.priority, supplier) }
              : x,
          ),
        }))
        const r = get().requests.find((x) => x.id === id)
        get().log({ type: 'request', actor: CURRENT_USER, message: `switched ${id} to ${supplier.name}`, propertyId: r?.propertyId })
      },

      markOrdered: (id) => {
        const r = get().requests.find((x) => x.id === id)
        if (!r || (r.status !== 'approved' && r.status !== 'pending')) return
        const poNumber = `PO-${7861 + get().requests.filter((x) => x.poNumber).length}`
        set((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, status: 'ordered', poNumber } : x)) }))
        get().log({ type: 'order', actor: CURRENT_USER, message: `placed purchase order ${poNumber} for ${id}`, propertyId: r.propertyId })
      },

      markInTransit: (id) => {
        const r = get().requests.find((x) => x.id === id)
        if (!r || r.status !== 'ordered') return
        set((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, status: 'in_transit' } : x)) }))
        get().log({ type: 'order', actor: CURRENT_USER, message: `marked ${r.poNumber ?? id} as in transit`, propertyId: r.propertyId })
      },

      markDelivered: (id) => {
        const r = get().requests.find((x) => x.id === id)
        if (!r || r.inventoryApplied || r.status === 'rejected' || r.status === 'pending') return
        const { inventory, products } = get()
        const updates = new Map<string, { before: number; after: number; productId: string }>()
        const nextInventory = [...inventory]
        for (const line of r.lines) {
          const idx = nextInventory.findIndex((i) => i.propertyId === r.propertyId && i.productId === line.productId)
          if (idx >= 0) {
            const it = nextInventory[idx]
            updates.set(it.id, { before: it.quantity, after: it.quantity + line.quantity, productId: it.productId })
            nextInventory[idx] = { ...it, quantity: it.quantity + line.quantity, lastUpdated: now() }
          } else {
            const product = products.find((p) => p.id === line.productId)
            const min = Math.max(2, Math.ceil(line.quantity / 2))
            nextInventory.push({ id: `inv-${r.propertyId}-${line.productId}`, propertyId: r.propertyId, productId: line.productId, quantity: line.quantity, minThreshold: min, dailyUsage: Math.max(0.1, min / 6), lastUpdated: now() })
            updates.set(`new-${line.productId}`, { before: 0, after: line.quantity, productId: product?.id ?? line.productId })
          }
        }
        set((s) => ({
          inventory: nextInventory,
          requests: s.requests.map((x) => (x.id === id ? { ...x, status: 'delivered', inventoryApplied: true, deliveredAt: now() } : x)),
        }))
        get().log({ type: 'delivery', actor: CURRENT_USER, message: `marked ${r.poNumber ?? id} as delivered`, propertyId: r.propertyId })
        updates.forEach((u) => get().log({ type: 'inventory', actor: CURRENT_USER, message: `received stock from ${id}`, propertyId: r.propertyId, productId: u.productId, before: u.before, after: u.after }))
      },

      combineRequests: (ids) => {
        const reqs = get().requests.filter((r) => ids.includes(r.id) && r.status === 'pending')
        if (reqs.length < 2 || new Set(reqs.map((r) => r.propertyId)).size !== 1) return null
        const merged = new Map<string, RestockLine>()
        reqs.flatMap((r) => r.lines).forEach((l) => {
          const cur = merged.get(l.productId)
          merged.set(l.productId, cur ? { ...cur, quantity: cur.quantity + l.quantity } : { ...l })
        })
        const priorityOrder: Priority[] = ['urgent', 'high', 'normal', 'low']
        const priority = priorityOrder.find((p) => reqs.some((r) => r.priority === p)) ?? 'normal'
        const newId = get().createRequest({ propertyId: reqs[0].propertyId, lines: [...merged.values()], priority, source: 'manual' })
        set((s) => ({
          requests: s.requests
            .filter((r) => !ids.includes(r.id))
            .map((r) => (r.id === newId ? { ...r, combinedFrom: reqs.map((x) => x.id) } : r)),
        }))
        get().log({ type: 'request', actor: CURRENT_USER, message: `combined ${reqs.map((r) => r.id).join(', ')} into ${newId}`, propertyId: reqs[0].propertyId })
        return newId
      },

      submitReport: ({ propertyId, submittedBy, method, transcript, items, notes }) => {
        const state = get()
        const reportId = `SR-${Math.max(3120, ...state.reports.map((r) => Number(r.id.split('-')[1]) || 0)) + 1}`
        let inventory = [...state.inventory]
        let updated = 0
        const lines: RestockLine[] = []
        let urgent = false
        const changes: { productId: string; before: number; after: number }[] = []

        for (const ex of items) {
          if (!ex.productId) continue
          const product = state.products.find((p) => p.id === ex.productId)
          if (!product) continue
          let idx = inventory.findIndex((i) => i.propertyId === propertyId && i.productId === ex.productId)
          if (idx < 0) {
            inventory.push({ id: `inv-${propertyId}-${ex.productId}`, propertyId, productId: ex.productId, quantity: 0, minThreshold: 6, dailyUsage: 1, lastUpdated: now() })
            idx = inventory.length - 1
          }
          const item = inventory[idx]
          if (ex.kind === 'remaining' || ex.kind === 'out') {
            const qty = ex.kind === 'out' ? 0 : Math.max(0, ex.quantity ?? 0)
            changes.push({ productId: ex.productId, before: item.quantity, after: qty })
            inventory[idx] = { ...item, quantity: qty, lastUpdated: now() }
            updated++
            const status = stockStatus(inventory[idx], state.settings.defaultCriticalRatio)
            if (status !== 'healthy') {
              if (status !== 'low') urgent = true
              lines.push({ productId: ex.productId, quantity: Math.max(1, suggestedOrder(inventory[idx])), unitCost: product.unitCost })
            }
          } else if (ex.kind === 'requested') {
            lines.push({ productId: ex.productId, quantity: Math.max(1, ex.quantity ?? 1), unitCost: product.unitCost })
          } else {
            lines.push({ productId: ex.productId, quantity: Math.max(1, suggestedOrder(item) || item.minThreshold), unitCost: product.unitCost })
          }
        }
        inventory = inventory.map((i) => i)
        set({ inventory })

        const requestIds: string[] = []
        if (lines.length) {
          requestIds.push(get().createRequest({ propertyId, lines, priority: urgent ? 'urgent' : 'high', source: 'report', reportId, requestedBy: submittedBy }))
        }

        const report: StockReport = {
          id: reportId,
          propertyId,
          submittedBy,
          method,
          source: 'qr',
          transcript,
          items,
          notes,
          createdAt: now(),
          restockRequestIds: requestIds,
        }
        set((s) => ({ reports: [report, ...s.reports] }))
        get().log({ type: 'report', actor: submittedBy, message: `submitted a ${method} inventory report (${reportId})`, propertyId })
        changes.forEach((c) => get().log({ type: 'inventory', actor: submittedBy, message: 'updated inventory from a stock report', propertyId, productId: c.productId, before: c.before, after: c.after }))
        return { report, updated, requestIds }
      },

      setAnomalyStatus: (id, status) => {
        const a = get().anomalies.find((x) => x.id === id) as Anomaly | undefined
        set((s) => ({ anomalies: s.anomalies.map((x) => (x.id === id ? { ...x, status } : x)) }))
        get().log({ type: 'anomaly', actor: CURRENT_USER, message: `marked anomaly "${a?.title}" as ${status}`, propertyId: a?.propertyId, productId: a?.productId })
      },

      inviteMember: ({ name, email, role }) => {
        const user: User = {
          id: uid('usr'),
          name,
          email,
          role,
          initials: name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase(),
          assignedPropertyIds: [],
          reportsSubmitted: 0,
          joinedAt: now(),
          status: 'invited',
        }
        set((s) => ({ staff: [...s.staff, user] }))
        get().log({ type: 'team', actor: CURRENT_USER, message: `invited ${name} as ${role}` })
      },
    }),
    {
      name: STORE_STORAGE_KEY,
      skipHydration: true,
      partialize: ({ ready: _ready, bootError: _bootError, authIdentity: _authIdentity, authStatus: _authStatus, ...rest }) => {
        if (isCloudMode()) return { settings: rest.settings, notificationsSeenAt: rest.notificationsSeenAt }
        const { products: _p, suppliers: _s, ...persisted } = rest
        return persisted
      },
      merge: (persisted, current) => {
        const seed = generateSeed(1)
        return { ...current, ...(persisted as object), products: seed.products, suppliers: seed.suppliers }
      },
    },
  ),
)
