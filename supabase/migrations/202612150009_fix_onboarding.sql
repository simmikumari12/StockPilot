-- Corrective migration for onboarding retries and demo seeding.
-- The original migrations remain immutable because they have already been applied.

create or replace function public.seed_demo_workspace(p_org uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_supplier uuid;
  v_property uuid;
  v_request uuid;
  v_product record;
  v_code text;
  i integer;
begin
  if p_org is null or not public.is_org_member(p_org, array['owner','admin']::public.member_role[]) then
    raise exception 'not authorized';
  end if;

  -- Each synthetic record has a stable key, making retries safe even if a
  -- previous invocation was interrupted outside the surrounding transaction.
  if not exists (select 1 from public.suppliers where organization_id = p_org and name = 'Peach State Supply Co.') then
    insert into public.suppliers (organization_id, name, contact_name, email, phone, lead_time_days, on_time_rate, rating)
    values (p_org, 'Peach State Supply Co.', 'Demo Supplier', 'orders@example.invalid', '', 2, .96, 4.8);
  end if;
  if not exists (select 1 from public.suppliers where organization_id = p_org and name = 'Southern Linen Works') then
    insert into public.suppliers (organization_id, name, contact_name, email, phone, lead_time_days, on_time_rate, rating)
    values (p_org, 'Southern Linen Works', 'Demo Supplier', 'orders@example.invalid', '', 3, .94, 4.6);
  end if;
  if not exists (select 1 from public.suppliers where organization_id = p_org and name = 'Atlanta Hospitality Goods') then
    insert into public.suppliers (organization_id, name, contact_name, email, phone, lead_time_days, on_time_rate, rating)
    values (p_org, 'Atlanta Hospitality Goods', 'Demo Supplier', 'orders@example.invalid', '', 4, .91, 4.4);
  end if;

  insert into public.products (organization_id, name, sku, unit, unit_plural, unit_cost, aliases) values
    (p_org, 'Bath Towels', 'DEMO-TOWEL', 'towel', 'towels', 12.50, array['bath towel']),
    (p_org, 'Hand Soap', 'DEMO-SOAP', 'bottle', 'bottles', 3.25, array['soap']),
    (p_org, 'Toilet Paper', 'DEMO-TP', 'roll', 'rolls', 1.10, array['toilet paper']),
    (p_org, 'Dish Soap', 'DEMO-DISH', 'bottle', 'bottles', 4.75, array['dish liquid']),
    (p_org, 'Trash Bags', 'DEMO-BAGS', 'bag', 'bags', 0.35, array['garbage bags']),
    (p_org, 'Laundry Pods', 'DEMO-PODS', 'pod', 'pods', 0.45, array['detergent']),
    (p_org, 'Coffee Pods', 'DEMO-COFFEE', 'pod', 'pods', 0.65, array['coffee']),
    (p_org, 'Microfiber Cloths', 'DEMO-CLOTH', 'cloth', 'cloths', 1.50, array['cleaning cloth'])
  on conflict (organization_id, sku) do nothing;

  for i in 1..50 loop
    v_code := 'HVN-' || (1000 + i);
    select id into v_property from public.properties where organization_id = p_org and code = v_code limit 1;
    if v_property is null then
      insert into public.properties (organization_id, code, name, neighborhood, city, address, bedrooms, bathrooms, occupancy, nightly_rate)
      values (p_org, v_code, 'Atlanta Property ' || i, 'Atlanta', 'Atlanta, GA', (100 + i) || ' Demo Street', 2, 2, .7, 180)
      returning id into v_property;
      insert into public.activity_logs (organization_id, type, message, property_id, metadata)
      values (p_org, 'team', 'Demo property added during workspace setup', v_property, jsonb_build_object('synthetic', true));
    end if;
  end loop;

  insert into public.inventory (organization_id, property_id, product_id, quantity, min_threshold, daily_usage)
  select p_org, pr.id, p.id, 8, 4, 1
  from public.properties pr cross join public.products p
  where pr.organization_id = p_org and p.organization_id = p_org and pr.code like 'HVN-%'
  on conflict (property_id, product_id) do nothing;

  for v_property in select id from public.properties where organization_id = p_org and code like 'HVN-%' order by code limit 10 loop
    if not exists (select 1 from public.restock_requests where organization_id = p_org and property_id = v_property and status = 'pending') then
      insert into public.restock_requests (organization_id, property_id, status, priority, expected_delivery)
      values (p_org, v_property, 'pending', 'normal', now() + interval '3 days') returning id into v_request;
      select id, unit_cost into v_product from public.products where organization_id = p_org order by sku limit 1;
      if v_product.id is not null then
        insert into public.restock_request_items (request_id, product_id, quantity, unit_cost)
        values (v_request, v_product.id, 4, v_product.unit_cost);
      end if;
    end if;
  end loop;
end;
$$;

revoke all on function public.seed_demo_workspace(uuid) from public;
grant execute on function public.seed_demo_workspace(uuid) to authenticated;

create or replace function public.create_organization_with_owner(p_name text, p_display_name text, p_seed_demo boolean default false)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_user uuid := auth.uid();
  v_name text := trim(p_name);
  v_display_name text := trim(p_display_name);
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if length(v_name) < 2 or length(v_display_name) < 2 then raise exception 'invalid organization or profile name'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text || ':' || v_name, 0));

  -- A successful RPC followed by a lost client response must be safe to retry.
  select id into v_org
  from public.organizations
  where created_by = v_user and name = v_name
  order by created_at desc
  limit 1;

  if v_org is null then
    insert into public.organizations (name, slug, created_by)
    values (v_name, regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8), v_user)
    returning id into v_org;
  end if;

  insert into public.organization_members (organization_id, user_id, role, status)
  values (v_org, v_user, 'owner', 'active')
  on conflict (organization_id, user_id) do update set role = 'owner', status = 'active';

  insert into public.profiles (user_id, display_name, email)
  select v_user, v_display_name, coalesce(email, '') from auth.users where id = v_user
  on conflict (user_id) do update set display_name = excluded.display_name;

  insert into public.organization_settings (organization_id) values (v_org)
  on conflict (organization_id) do nothing;

  if p_seed_demo then perform public.seed_demo_workspace(v_org); end if;
  return v_org;
end;
$$;

revoke all on function public.create_organization_with_owner(text, text, boolean) from public;
grant execute on function public.create_organization_with_owner(text, text, boolean) to authenticated;
