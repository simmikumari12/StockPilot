export type StockStatus = 'healthy' | 'low' | 'critical' | 'out'

export type ProductCategory =
  | 'Bathroom'
  | 'Bedroom'
  | 'Kitchen'
  | 'Cleaning'
  | 'Laundry'
  | 'Guest amenities'
  | 'Maintenance'

export type ConsumptionGroup =
  | 'Toiletries'
  | 'Linens'
  | 'Cleaning supplies'
  | 'Kitchen essentials'
  | 'Paper products'
  | 'Guest amenities'
  | 'Maintenance'

export interface Product {
  id: string
  name: string
  sku: string
  category: ProductCategory
  group: ConsumptionGroup
  unit: string
  unitPlural: string
  unitCost: number
  supplierId: string
  aliases: string[]
}

export interface Property {
  id: string
  name: string
  neighborhood: string
  city: string
  address: string
  bedrooms: number
  bathrooms: number
  occupancy: number
  image: string
  lastInspection: string
  assignedStaffIds: string[]
  nightlyRate: number
}

export interface InventoryItem {
  id: string
  propertyId: string
  productId: string
  quantity: number
  minThreshold: number
  dailyUsage: number
  lastUpdated: string
}

export interface Supplier {
  id: string
  name: string
  contactName: string
  email: string
  phone: string
  leadTimeDays: number
  onTimeRate: number
  rating: number
  categories: ProductCategory[]
  website: string
}

export type UserRole = 'Operations Manager' | 'Supervisor' | 'Housekeeper' | 'Maintenance' | 'Procurement'

export interface User {
  id: string
  name: string
  initials: string
  email: string
  role: UserRole
  assignedPropertyIds: string[]
  reportsSubmitted: number
  joinedAt: string
  status: 'active' | 'invited'
}

export type RestockStatus = 'pending' | 'approved' | 'ordered' | 'in_transit' | 'delivered' | 'rejected'
export type Priority = 'urgent' | 'high' | 'normal' | 'low'

export interface RestockLine {
  productId: string
  quantity: number
  unitCost: number
}

export interface RestockRequest {
  id: string
  propertyId: string
  lines: RestockLine[]
  priority: Priority
  status: RestockStatus
  requestedBy: string
  supplierId: string
  createdAt: string
  expectedDelivery: string
  aiRecommendation: string
  source: 'report' | 'auto' | 'manual' | 'assistant'
  reportId?: string
  poNumber?: string
  rejectionReason?: string
  deliveredAt?: string
  inventoryApplied: boolean
  combinedFrom?: string[]
}

export interface PurchaseOrder {
  poNumber: string
  requestId: string
  supplierId: string
  propertyId: string
  total: number
  status: RestockStatus
  orderedAt: string
}

export type ExtractedKind = 'remaining' | 'requested' | 'out' | 'unknown'

export interface ExtractedItem {
  id: string
  productId: string | null
  name: string
  kind: ExtractedKind
  quantity: number | null
  unit: string
  confidence: number
}

export interface StockReport {
  id: string
  propertyId: string
  submittedBy: string
  method: 'voice' | 'typed' | 'manual'
  source: 'qr' | 'app'
  transcript: string
  items: ExtractedItem[]
  notes: string
  createdAt: string
  restockRequestIds: string[]
}

export interface Forecast {
  date: string
  actual: number | null
  predicted: number | null
  lower: number | null
  upper: number | null
}

export type AnomalyStatus = 'open' | 'acknowledged' | 'investigating' | 'resolved'

export interface Anomaly {
  id: string
  title: string
  severity: 'critical' | 'warning' | 'info'
  propertyId: string
  productId: string
  expected: number
  actual: number
  unit: string
  detectedAt: string
  status: AnomalyStatus
  suggestion: string
}

export type ActivityType =
  | 'report'
  | 'approval'
  | 'rejection'
  | 'anomaly'
  | 'inventory'
  | 'order'
  | 'delivery'
  | 'request'
  | 'team'
  | 'settings'

export interface ActivityEvent {
  id: string
  type: ActivityType
  actor: string
  message: string
  propertyId?: string
  productId?: string
  before?: number
  after?: number
  timestamp: string
}

export interface Settings {
  orgName: string
  defaultCriticalRatio: number
  forecastHorizon: number
  forecastModel: string
  autoRestock: boolean
  autoApproveUnder: number
  consolidateOrders: boolean
  notifyCritical: boolean
  notifyReports: boolean
  notifyDigest: boolean
  publicBaseUrl: string
}

export interface Notification {
  id: string
  title: string
  body: string
  href: string
  timestamp: string
  read: boolean
}
