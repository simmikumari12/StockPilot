import { createClient } from '@/lib/supabase/client'
import type { DemoData } from '@/lib/mock-data/seed'
import type { AuthIdentity, WorkspaceMembership } from '@/store/app-store'
import type { Settings } from '@/types'

export type CloudWorkspace = {
  data: Partial<DemoData>
  settings: Settings
  organizationId?: string
  identity: AuthIdentity
  hasOrganization: boolean
}

export async function loadCloudWorkspace(selectedOrganizationId?: string): Promise<CloudWorkspace> {
  const supabase = createClient() as any
  const { data: userResult, error: userError } = await supabase.auth.getUser()
  if (userError || !userResult.user) throw new Error('authentication required')
  const user = userResult.user
  const [{ data: membershipRows, error: membershipError }, { data: profile, error: profileError }] =
    await Promise.all([
      supabase
        .from('organization_members')
        .select('organization_id, role, status, created_at')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('display_name, email, avatar_url')
        .eq('user_id', user.id)
        .maybeSingle(),
    ])
  if (membershipError) throw membershipError
  if (profileError) throw profileError
  const memberships = (membershipRows ?? []) as Array<{ organization_id: string; role: string }>
  const organizationIds = memberships.map((membership) => membership.organization_id)
  const { data: organizations, error: organizationError } = organizationIds.length
    ? await supabase.from('organizations').select('id, name').in('id', organizationIds)
    : { data: [], error: null }
  if (organizationError) throw organizationError
  const names = new Map<string, string>(
    (organizations ?? []).map((organization: { id: string; name: string }): [string, string] => [
      organization.id,
      organization.name,
    ]),
  )
  const availableMemberships: WorkspaceMembership[] = memberships.map((membership) => ({
    organizationId: membership.organization_id,
    organizationName: names.get(membership.organization_id) ?? 'StockPilot workspace',
    role: membership.role,
  }))
  const organizationId =
    selectedOrganizationId && organizationIds.includes(selectedOrganizationId)
      ? selectedOrganizationId
      : organizationIds[0]
  const selectedMembership = availableMemberships.find(
    (membership) => membership.organizationId === organizationId,
  )
  const identity: AuthIdentity = {
    userId: user.id,
    email: user.email ?? profile?.email ?? '',
    fullName:
      profile?.display_name ??
      user.user_metadata?.display_name ??
      user.user_metadata?.full_name ??
      user.email?.split('@')[0] ??
      'StockPilot user',
    avatarUrl: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? null,
    organizationId: selectedMembership?.organizationId ?? null,
    role: selectedMembership?.role ?? null,
    memberships: availableMemberships,
  }
  if (!organizationId)
    return { data: emptyData(), settings: defaultSettings(), identity, hasOrganization: false }

  const results = await Promise.all([
    supabase.from('organizations').select('name').eq('id', organizationId).single(),
    supabase.from('properties').select('*').eq('organization_id', organizationId).eq('active', true),
    supabase.from('products').select('*').eq('organization_id', organizationId),
    supabase.from('suppliers').select('*').eq('organization_id', organizationId),
    supabase.from('inventory').select('*').eq('organization_id', organizationId),
    supabase.from('organization_settings').select('*').eq('organization_id', organizationId).maybeSingle(),
    supabase
      .from('stock_reports')
      .select('*,stock_report_items(*)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }),
    supabase
      .from('restock_requests')
      .select('*,restock_request_items(*)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }),
    supabase
      .from('activity_logs')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(400),
    supabase.from('anomalies').select('*').eq('organization_id', organizationId),
  ])
  const failed = results.find((result: { error?: unknown }) => result.error)
  if (failed?.error) throw failed.error
  const [orgResult, propertyResult, productResult, supplierResult, inventoryResult, settingsResult] = results
  const properties = (propertyResult.data ?? []) as any[]
  const products = (productResult.data ?? []) as any[]
  const suppliers = (supplierResult.data ?? []) as any[]
  const inventory = (inventoryResult.data ?? []) as any[]
  const settings = settingsResult.data as any
  const requests = (results[7].data ?? []).map((r: any) => ({
    id: r.id,
    propertyId: r.property_id,
    priority: r.priority,
    status: r.status,
    requestedBy: r.requested_by === user.id ? identity.fullName : 'Staff',
    supplierId: r.supplier_id ?? '',
    createdAt: r.created_at,
    expectedDelivery: r.expected_delivery ?? '',
    aiRecommendation: '',
    source: r.source_report_id ? 'report' : 'manual',
    reportId: r.source_report_id,
    rejectionReason: r.rejection_reason,
    deliveredAt: r.delivered_at,
    inventoryApplied: r.inventory_applied,
    lines: (r.restock_request_items ?? []).map((l: any) => ({
      productId: l.product_id,
      quantity: l.quantity,
      unitCost: Number(l.unit_cost),
    })),
  }))
  return {
    organizationId,
    identity,
    hasOrganization: true,
    settings: {
      ...defaultSettings(),
      orgName:
        (orgResult.data as any)?.name ?? selectedMembership?.organizationName ?? 'StockPilot workspace',
      defaultCriticalRatio: Number(settings?.default_critical_ratio ?? 0.2),
      forecastHorizon: Number(settings?.forecast_horizon ?? 14),
      forecastModel: settings?.forecast_model ?? 'XGBoost',
      autoRestock: settings?.auto_restock ?? true,
      autoApproveUnder: Number(settings?.auto_approve_under ?? 150),
    },
    data: {
      anchor: Date.now(),
      properties: properties.map((row) => ({
        id: row.id,
        name: row.name,
        neighborhood: row.neighborhood,
        city: row.city,
        address: row.address,
        bedrooms: row.bedrooms,
        bathrooms: Number(row.bathrooms),
        occupancy: Number(row.occupancy),
        image: row.image_url ?? '/placeholder.jpg',
        lastInspection: row.updated_at,
        assignedStaffIds: [],
        nightlyRate: Number(row.nightly_rate),
      })),
      products: products.map((row) => ({
        id: row.id,
        name: row.name,
        sku: row.sku,
        category: 'Maintenance' as const,
        group: 'Maintenance' as const,
        unit: row.unit,
        unitPlural: row.unit_plural,
        unitCost: Number(row.unit_cost),
        supplierId: '',
        aliases: row.aliases ?? [],
      })),
      suppliers: suppliers.map((row) => ({
        id: row.id,
        name: row.name,
        contactName: row.contact_name,
        email: row.email,
        phone: row.phone,
        leadTimeDays: row.lead_time_days,
        onTimeRate: Number(row.on_time_rate),
        rating: Number(row.rating),
        categories: [],
        website: row.website ?? '',
      })),
      staff: [],
      inventory: inventory.map((row) => ({
        id: row.id,
        propertyId: row.property_id,
        productId: row.product_id,
        quantity: row.quantity,
        minThreshold: row.min_threshold,
        dailyUsage: Number(row.daily_usage),
        lastUpdated: row.last_updated,
      })),
      requests,
      reports: (results[6].data ?? []).map((r: any) => ({
        id: r.id,
        propertyId: r.property_id,
        createdAt: r.created_at,
        notes: r.notes,
        transcript: r.transcript,
        method: r.method,
        source: r.source,
        submittedBy: r.submitted_by === user.id ? identity.fullName : 'Staff',
        restockRequestIds: requests.filter((q: any) => q.reportId === r.id).map((q: any) => q.id),
        items: (r.stock_report_items ?? []).map((i: any) => ({ ...i, productId: i.product_id })),
      })),
      activity: (results[8].data ?? []).map((a: any) => ({
        id: a.id,
        actor: a.actor_id === user.id ? identity.fullName : 'Workspace',
        type: a.type,
        message: a.message,
        timestamp: a.created_at,
        propertyId: a.property_id,
        productId: a.product_id,
        before: a.metadata?.before,
        after: a.metadata?.after,
      })),
      anomalies: (results[9].data ?? []).map((a: any) => ({
        ...a,
        propertyId: a.property_id,
        productId: a.product_id,
        detectedAt: a.detected_at,
        unit: products.find((p) => p.id === a.product_id)?.unit_plural ?? 'units',
      })),
    },
  }
}

export function defaultSettings(): Settings {
  return {
    orgName: 'StockPilot workspace',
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
}
function emptyData(): Partial<DemoData> {
  return {
    anchor: Date.now(),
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
}
