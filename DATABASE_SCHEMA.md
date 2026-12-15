# StockPilot v0.3 database schema

The schema is normalized around `organizations`. Every management table carries `organization_id`; child tables retain foreign keys to their parent and RLS verifies membership before access.

```mermaid
erDiagram
  organizations ||--o{ organization_members : has
  organizations ||--o{ properties : owns
  properties ||--o{ inventory : contains
  products ||--o{ inventory : tracked
  inventory ||--o{ inventory_transactions : records
  properties ||--o{ stock_reports : receives
  stock_reports ||--o{ stock_report_items : contains
  properties ||--o{ restock_requests : requests
  restock_requests ||--o{ restock_request_items : contains
  restock_requests ||--o{ purchase_orders : becomes
  suppliers ||--o{ supplier_products : offers
  products ||--o{ supplier_products : sourced
  properties ||--o{ property_qr_tokens : exposes
  organizations ||--|| organization_settings : configures
```

Tables and responsibilities are defined in `supabase/migrations/202612150001_initial_schema.sql`. Monetary values use `numeric(12,2)`, inventory is non-negative, and `(property_id, product_id)` is unique.

Inventory changes must use the `adjust_inventory` function or an equivalent transactional server operation. Stock reports use `process_stock_report`; delivery uses `deliver_purchase_order`. Both lock rows and accept idempotency keys.
