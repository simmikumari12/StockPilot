export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      organizations: { Row: Organization; Insert: OrganizationInsert; Update: Partial<OrganizationInsert> }
      profiles: { Row: Profile; Insert: ProfileInsert; Update: Partial<ProfileInsert> }
      organization_members: { Row: OrganizationMember; Insert: OrganizationMemberInsert; Update: Partial<OrganizationMemberInsert> }
      properties: { Row: PropertyRow; Insert: PropertyInsert; Update: Partial<PropertyInsert> }
      product_categories: { Row: PropertyCategoryRow; Insert: ProductCategoryInsert; Update: Partial<ProductCategoryInsert> }
      products: { Row: ProductRow; Insert: ProductInsert; Update: Partial<ProductInsert> }
      inventory: { Row: InventoryRow; Insert: InventoryInsert; Update: Partial<InventoryInsert> }
      inventory_transactions: { Row: InventoryTransaction; Insert: InventoryTransactionInsert; Update: Partial<InventoryTransactionInsert> }
      stock_reports: { Row: StockReportRow; Insert: StockReportInsert; Update: Partial<StockReportInsert> }
      stock_report_items: { Row: StockReportItem; Insert: StockReportItemInsert; Update: Partial<StockReportItemInsert> }
      restock_requests: { Row: RestockRequestRow; Insert: RestockRequestInsert; Update: Partial<RestockRequestInsert> }
      restock_request_items: { Row: RestockRequestItem; Insert: RestockRequestItemInsert; Update: Partial<RestockRequestItemInsert> }
      suppliers: { Row: SupplierRow; Insert: SupplierInsert; Update: Partial<SupplierInsert> }
      supplier_products: { Row: SupplierProduct; Insert: SupplierProductInsert; Update: Partial<SupplierProductInsert> }
      purchase_orders: { Row: PurchaseOrderRow; Insert: PurchaseOrderInsert; Update: Partial<PurchaseOrderInsert> }
      purchase_order_items: { Row: PurchaseOrderItem; Insert: PurchaseOrderItemInsert; Update: Partial<PurchaseOrderItemInsert> }
      anomalies: { Row: AnomalyRow; Insert: AnomalyInsert; Update: Partial<AnomalyInsert> }
      notifications: { Row: NotificationRow; Insert: NotificationInsert; Update: Partial<NotificationInsert> }
      activity_logs: { Row: ActivityLogRow; Insert: ActivityLogInsert; Update: Partial<ActivityLogInsert> }
      organization_settings: { Row: OrganizationSettings; Insert: OrganizationSettingsInsert; Update: Partial<OrganizationSettingsInsert> }
      property_qr_tokens: { Row: PropertyQrToken; Insert: PropertyQrTokenInsert; Update: Partial<PropertyQrTokenInsert> }
    }
    Functions: {
      adjust_inventory: { Args: { p_inventory_id: string; p_new_quantity: number; p_reason: string; p_idempotency_key?: string }; Returns: Json }
      process_stock_report: { Args: { p_token: string; p_report: Json; p_idempotency_key: string }; Returns: Json }
      deliver_purchase_order: { Args: { p_purchase_order_id: string; p_idempotency_key: string }; Returns: Json }
    }
  }
}

type Base = { id: string; created_at: string; updated_at: string }
type OrgOwned = Base & { organization_id: string }
export type Organization = Base & { name: string; slug: string; created_by: string }
export type OrganizationInsert = Omit<Organization, keyof Base | 'id'> & Partial<Pick<Organization, 'id'>>
export type Profile = Base & { user_id: string; display_name: string; email: string; avatar_url: string | null }
export type ProfileInsert = Omit<Profile, keyof Base | 'id'> & Partial<Pick<Profile, 'id'>>
export type MemberRole = 'owner' | 'admin' | 'operations_manager' | 'housekeeping' | 'viewer'
export type OrganizationMember = OrgOwned & { user_id: string; role: MemberRole; status: 'active' | 'invited' }
export type OrganizationMemberInsert = Omit<OrganizationMember, keyof Base | 'id'> & Partial<Pick<OrganizationMember, 'id'>>
export type PropertyRow = OrgOwned & { code: string; name: string; neighborhood: string; city: string; address: string; bedrooms: number; bathrooms: number; occupancy: number; image_url: string | null; nightly_rate: number; active: boolean }
export type PropertyInsert = Omit<PropertyRow, keyof Base | 'id'> & Partial<Pick<PropertyRow, 'id'>>
export type PropertyCategoryRow = OrgOwned & { name: string }
export type ProductCategoryInsert = Omit<PropertyCategoryRow, keyof Base | 'id'> & Partial<Pick<PropertyCategoryRow, 'id'>>
export type ProductRow = OrgOwned & { category_id: string | null; name: string; sku: string; unit: string; unit_plural: string; unit_cost: number; aliases: string[] }
export type ProductInsert = Omit<ProductRow, keyof Base | 'id'> & Partial<Pick<ProductRow, 'id'>>
export type InventoryRow = OrgOwned & { property_id: string; product_id: string; quantity: number; min_threshold: number; daily_usage: number; last_updated: string }
export type InventoryInsert = Omit<InventoryRow, keyof Base | 'id'> & Partial<Pick<InventoryRow, 'id'>>
export type InventoryTransaction = OrgOwned & { inventory_id: string; property_id: string; product_id: string; previous_quantity: number; new_quantity: number; quantity_delta: number; reason: string; actor_id: string | null; source_report_id: string | null; purchase_order_id: string | null; idempotency_key: string | null }
export type InventoryTransactionInsert = Omit<InventoryTransaction, keyof Base | 'id'> & Partial<Pick<InventoryTransaction, 'id'>>
export type StockReportRow = OrgOwned & { property_id: string; submitted_by: string | null; method: string; source: string; transcript: string; notes: string; idempotency_key: string }
export type StockReportInsert = Omit<StockReportRow, keyof Base | 'id'> & Partial<Pick<StockReportRow, 'id'>>
export type StockReportItem = Base & { report_id: string; product_id: string | null; name: string; kind: string; quantity: number | null; unit: string; confidence: number }
export type StockReportItemInsert = Omit<StockReportItem, keyof Base | 'id'> & Partial<Pick<StockReportItem, 'id'>>
export type RestockRequestRow = OrgOwned & { property_id: string; status: string; priority: string; requested_by: string | null; supplier_id: string | null; source_report_id: string | null; expected_delivery: string | null; rejection_reason: string | null; delivered_at: string | null; inventory_applied: boolean }
export type RestockRequestInsert = Omit<RestockRequestRow, keyof Base | 'id'> & Partial<Pick<RestockRequestRow, 'id'>>
export type RestockRequestItem = Base & { request_id: string; product_id: string; quantity: number; unit_cost: number }
export type RestockRequestItemInsert = Omit<RestockRequestItem, keyof Base | 'id'> & Partial<Pick<RestockRequestItem, 'id'>>
export type SupplierRow = OrgOwned & { name: string; contact_name: string; email: string; phone: string; lead_time_days: number; on_time_rate: number; rating: number; website: string | null }
export type SupplierInsert = Omit<SupplierRow, keyof Base | 'id'> & Partial<Pick<SupplierRow, 'id'>>
export type SupplierProduct = OrgOwned & { supplier_id: string; product_id: string; unit_cost: number; preferred: boolean }
export type SupplierProductInsert = Omit<SupplierProduct, keyof Base | 'id'> & Partial<Pick<SupplierProduct, 'id'>>
export type PurchaseOrderRow = OrgOwned & { request_id: string; po_number: string; supplier_id: string; status: string; total: number; ordered_at: string; delivered_at: string | null }
export type PurchaseOrderInsert = Omit<PurchaseOrderRow, keyof Base | 'id'> & Partial<Pick<PurchaseOrderRow, 'id'>>
export type PurchaseOrderItem = Base & { purchase_order_id: string; product_id: string; quantity: number; unit_cost: number }
export type PurchaseOrderItemInsert = Omit<PurchaseOrderItem, keyof Base | 'id'> & Partial<Pick<PurchaseOrderItem, 'id'>>
export type AnomalyRow = OrgOwned & { property_id: string; product_id: string; title: string; severity: string; expected: number; actual: number; status: string; suggestion: string; detected_at: string }
export type AnomalyInsert = Omit<AnomalyRow, keyof Base | 'id'> & Partial<Pick<AnomalyRow, 'id'>>
export type NotificationRow = OrgOwned & { user_id: string; title: string; body: string; href: string; read_at: string | null }
export type NotificationInsert = Omit<NotificationRow, keyof Base | 'id'> & Partial<Pick<NotificationRow, 'id'>>
export type ActivityLogRow = OrgOwned & { actor_id: string | null; type: string; message: string; property_id: string | null; product_id: string | null; metadata: Json }
export type ActivityLogInsert = Omit<ActivityLogRow, keyof Base | 'id'> & Partial<Pick<ActivityLogRow, 'id'>>
export type OrganizationSettings = OrgOwned & { default_critical_ratio: number; forecast_horizon: number; forecast_model: string; auto_restock: boolean; auto_approve_under: number }
export type OrganizationSettingsInsert = Omit<OrganizationSettings, keyof Base | 'id'> & Partial<Pick<OrganizationSettings, 'id'>>
export type PropertyQrToken = Base & { property_id: string; token_hash: string; expires_at: string | null; revoked_at: string | null; last_used_at: string | null }
export type PropertyQrTokenInsert = Omit<PropertyQrToken, keyof Base | 'id'> & Partial<Pick<PropertyQrToken, 'id'>>
