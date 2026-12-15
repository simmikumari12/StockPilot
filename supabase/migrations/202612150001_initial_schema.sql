-- StockPilot v0.3 initial multi-tenant schema. Apply with Supabase CLI.
create extension if not exists pgcrypto;

create type public.member_role as enum ('owner', 'admin', 'operations_manager', 'housekeeping', 'viewer');
create type public.member_status as enum ('active', 'invited');

create or replace function public.set_updated_at() returns trigger
language plpgsql security invoker set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

create table public.organizations (
  id uuid primary key default gen_random_uuid(), name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'), created_by uuid not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 2 and 120), email text not null,
  avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.organization_members (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, role public.member_role not null,
  status public.member_status not null default 'active', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create table public.properties (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null, name text not null, neighborhood text not null default '', city text not null default '', address text not null default '',
  bedrooms integer not null default 0 check (bedrooms >= 0), bathrooms numeric(4,1) not null default 0 check (bathrooms >= 0),
  occupancy numeric(5,4) not null default 0 check (occupancy between 0 and 1), image_url text, nightly_rate numeric(12,2) not null default 0 check (nightly_rate >= 0),
  active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id, code)
);
create table public.property_assignments (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), unique (property_id, user_id)
);
create table public.product_categories (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (organization_id, name)
);
create table public.products (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.product_categories(id) on delete set null, name text not null, sku text not null, unit text not null,
  unit_plural text not null, unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0), aliases text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (organization_id, sku)
);
create table public.inventory (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade, product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null default 0 check (quantity >= 0), min_threshold integer not null default 0 check (min_threshold >= 0),
  daily_usage numeric(12,3) not null default 0 check (daily_usage >= 0), last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (property_id, product_id)
);
create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  inventory_id uuid not null references public.inventory(id) on delete restrict, property_id uuid not null references public.properties(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict, previous_quantity integer not null check (previous_quantity >= 0),
  new_quantity integer not null check (new_quantity >= 0), quantity_delta integer not null, reason text not null check (length(trim(reason)) > 0),
  actor_id uuid references auth.users(id) on delete set null, source_report_id uuid, purchase_order_id uuid, idempotency_key text,
  created_at timestamptz not null default now(), unique (organization_id, idempotency_key)
);
create table public.stock_reports (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict, submitted_by uuid references auth.users(id) on delete set null,
  method text not null check (method in ('voice','typed','manual')), source text not null check (source in ('qr','app')),
  transcript text not null default '', notes text not null default '', idempotency_key text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (organization_id, idempotency_key)
);
create table public.stock_report_items (
  id uuid primary key default gen_random_uuid(), report_id uuid not null references public.stock_reports(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null, name text not null, kind text not null check (kind in ('remaining','requested','out','unknown')),
  quantity integer check (quantity is null or quantity >= 0), unit text not null default '', confidence numeric(5,4) not null default 0 check (confidence between 0 and 1),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.suppliers (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, contact_name text not null default '', email text not null default '', phone text not null default '', lead_time_days integer not null default 0 check (lead_time_days >= 0),
  on_time_rate numeric(5,4) not null default 0 check (on_time_rate between 0 and 1), rating numeric(4,2) not null default 0 check (rating between 0 and 5), website text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.supplier_products (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade, product_id uuid not null references public.products(id) on delete cascade,
  unit_cost numeric(12,2) not null check (unit_cost >= 0), preferred boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (supplier_id, product_id)
);
create table public.restock_requests (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict, status text not null default 'pending' check (status in ('pending','approved','ordered','in_transit','delivered','rejected')),
  priority text not null default 'normal' check (priority in ('urgent','high','normal','low')), requested_by uuid references auth.users(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null, source_report_id uuid references public.stock_reports(id) on delete set null,
  expected_delivery timestamptz, rejection_reason text, delivered_at timestamptz, inventory_applied boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.restock_request_items (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.restock_requests(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict, quantity integer not null check (quantity > 0), unit_cost numeric(12,2) not null check (unit_cost >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  request_id uuid not null references public.restock_requests(id) on delete restrict, po_number text not null, supplier_id uuid references public.suppliers(id) on delete restrict,
  status text not null default 'ordered' check (status in ('ordered','in_transit','delivered','rejected')), total numeric(12,2) not null check (total >= 0), ordered_at timestamptz not null default now(), delivered_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (organization_id, po_number)
);
create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(), purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict, quantity integer not null check (quantity > 0), unit_cost numeric(12,2) not null check (unit_cost >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.anomalies (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict, product_id uuid not null references public.products(id) on delete restrict,
  title text not null, severity text not null check (severity in ('critical','warning','info')), expected numeric not null, actual numeric not null,
  status text not null default 'open' check (status in ('open','acknowledged','investigating','resolved')), suggestion text not null default '', detected_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, title text not null, body text not null, href text not null default '/', read_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null, type text not null, message text not null, property_id uuid references public.properties(id) on delete set null,
  product_id uuid references public.products(id) on delete set null, metadata jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.organization_settings (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null unique references public.organizations(id) on delete cascade,
  default_critical_ratio numeric(5,4) not null default .2 check (default_critical_ratio between 0 and 1), forecast_horizon integer not null default 14 check (forecast_horizon > 0),
  forecast_model text not null default 'XGBoost', auto_restock boolean not null default true, auto_approve_under numeric(12,2) not null default 150 check (auto_approve_under >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.property_qr_tokens (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade, token_hash text not null unique, expires_at timestamptz, revoked_at timestamptz, last_used_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create index idx_members_user on public.organization_members(user_id);
create index idx_properties_org on public.properties(organization_id);
create index idx_inventory_property on public.inventory(organization_id, property_id);
create index idx_transactions_inventory on public.inventory_transactions(organization_id, inventory_id, created_at desc);
create index idx_reports_property on public.stock_reports(organization_id, property_id, created_at desc);
create index idx_activity_org on public.activity_logs(organization_id, created_at desc);
create index idx_qr_property on public.property_qr_tokens(property_id) where revoked_at is null;

do $$ declare t text; begin
  foreach t in array array['organizations','profiles','organization_members','properties','property_assignments','product_categories','products','inventory','inventory_transactions','stock_reports','stock_report_items','suppliers','supplier_products','restock_requests','restock_request_items','purchase_orders','purchase_order_items','anomalies','notifications','activity_logs','organization_settings','property_qr_tokens'] loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
