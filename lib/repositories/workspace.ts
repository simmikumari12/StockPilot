import { createClient } from '@/lib/supabase/client'
import type { DemoData } from '@/lib/mock-data/seed'
import type { Settings } from '@/types'

export type CloudWorkspace = { data: Partial<DemoData>; settings: Settings; organizationId?: string }

export async function loadCloudWorkspace(): Promise<CloudWorkspace> {
  const supabase = createClient() as any
  const { data: membership, error } = await supabase.from('organization_members').select('organization_id, role').limit(1).maybeSingle()
  if (error) throw error
  if (!membership) return { data: emptyData(), settings: defaultSettings() }
  const orgId = membership.organization_id
  const results = await Promise.all([
    supabase.from('organizations').select('name').eq('id', orgId).single(),
    supabase.from('properties').select('*').eq('organization_id', orgId).eq('active', true),
    supabase.from('products').select('*').eq('organization_id', orgId),
    supabase.from('suppliers').select('*').eq('organization_id', orgId),
    supabase.from('inventory').select('*').eq('organization_id', orgId),
    supabase.from('organization_settings').select('*').eq('organization_id', orgId).maybeSingle(),
  ])
  const failed = results.find((result) => result.error)
  if (failed?.error) throw failed.error
  const [orgResult, propertyResult, productResult, supplierResult, inventoryResult, settingsResult] = results
  const properties = (propertyResult.data ?? []) as any[]; const products = (productResult.data ?? []) as any[]; const suppliers = (supplierResult.data ?? []) as any[]; const inventory = (inventoryResult.data ?? []) as any[]; const settings = settingsResult.data as any
  return {
    organizationId: orgId,
    settings: { ...defaultSettings(), orgName: (orgResult.data as any)?.name ?? 'StockPilot workspace', defaultCriticalRatio: Number(settings?.default_critical_ratio ?? .2), forecastHorizon: Number(settings?.forecast_horizon ?? 14), forecastModel: settings?.forecast_model ?? 'XGBoost', autoRestock: settings?.auto_restock ?? true, autoApproveUnder: Number(settings?.auto_approve_under ?? 150) },
    data: {
      anchor: Date.now(), properties: properties.map((row) => ({ id: row.id, name: row.name, neighborhood: row.neighborhood, city: row.city, address: row.address, bedrooms: row.bedrooms, bathrooms: Number(row.bathrooms), occupancy: Number(row.occupancy), image: row.image_url ?? '/placeholder.jpg', lastInspection: row.updated_at, assignedStaffIds: [], nightlyRate: Number(row.nightly_rate) })),
      products: products.map((row) => ({ id: row.id, name: row.name, sku: row.sku, category: 'Maintenance' as const, group: 'Maintenance' as const, unit: row.unit, unitPlural: row.unit_plural, unitCost: Number(row.unit_cost), supplierId: '', aliases: row.aliases ?? [] })),
      suppliers: suppliers.map((row) => ({ id: row.id, name: row.name, contactName: row.contact_name, email: row.email, phone: row.phone, leadTimeDays: row.lead_time_days, onTimeRate: Number(row.on_time_rate), rating: Number(row.rating), categories: [], website: row.website ?? '' })),
      staff: [], inventory: inventory.map((row) => ({ id: row.id, propertyId: row.property_id, productId: row.product_id, quantity: row.quantity, minThreshold: row.min_threshold, dailyUsage: Number(row.daily_usage), lastUpdated: row.last_updated })), requests: [], reports: [], activity: [], anomalies: [],
    },
  }
}

function defaultSettings(): Settings { return { orgName: 'StockPilot workspace', defaultCriticalRatio: .2, forecastHorizon: 14, forecastModel: 'XGBoost', autoRestock: true, autoApproveUnder: 150, consolidateOrders: true, notifyCritical: true, notifyReports: true, notifyDigest: false, publicBaseUrl: '' } }
function emptyData(): Partial<DemoData> { return { anchor: Date.now(), properties: [], products: [], suppliers: [], staff: [], inventory: [], requests: [], reports: [], activity: [], anomalies: [] } }
