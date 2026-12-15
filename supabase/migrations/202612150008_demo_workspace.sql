create or replace function public.seed_demo_workspace(p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_supplier uuid; v_property uuid; v_request uuid; v_product record; i integer;
begin
  if p_org is null or not public.is_org_member(p_org, array['owner','admin']::public.member_role[]) then
    raise exception 'not authorized';
  end if;
  if exists (select 1 from public.properties where organization_id = p_org) then return; end if;
  insert into public.suppliers (organization_id, name, contact_name, email, phone, lead_time_days, on_time_rate, rating) values
    (p_org, 'Peach State Supply Co.', 'Demo Supplier', 'orders@example.invalid', '', 2, .96, 4.8),
    (p_org, 'Southern Linen Works', 'Demo Supplier', 'orders@example.invalid', '', 3, .94, 4.6),
    (p_org, 'Atlanta Hospitality Goods', 'Demo Supplier', 'orders@example.invalid', '', 4, .91, 4.4) returning id into v_supplier;
  insert into public.products (organization_id, name, sku, unit, unit_plural, unit_cost, aliases) values
    (p_org, 'Bath Towels', 'DEMO-TOWEL', 'towel', 'towels', 12.50, array['bath towel']),
    (p_org, 'Hand Soap', 'DEMO-SOAP', 'bottle', 'bottles', 3.25, array['soap']),
    (p_org, 'Toilet Paper', 'DEMO-TP', 'roll', 'rolls', 1.10, array['toilet paper']),
    (p_org, 'Dish Soap', 'DEMO-DISH', 'bottle', 'bottles', 4.75, array['dish liquid']),
    (p_org, 'Trash Bags', 'DEMO-BAGS', 'bag', 'bags', 0.35, array['garbage bags']),
    (p_org, 'Laundry Pods', 'DEMO-PODS', 'pod', 'pods', 0.45, array['detergent']),
    (p_org, 'Coffee Pods', 'DEMO-COFFEE', 'pod', 'pods', 0.65, array['coffee']),
    (p_org, 'Microfiber Cloths', 'DEMO-CLOTH', 'cloth', 'cloths', 1.50, array['cleaning cloth']);
  for i in 1..50 loop
    insert into public.properties (organization_id, code, name, neighborhood, city, address, bedrooms, bathrooms, occupancy, nightly_rate) values (p_org, 'HVN-' || (1000+i), 'Atlanta Property ' || i, 'Atlanta', 'Atlanta, GA', (100+i) || ' Demo Street', 2, 2, .7, 180) returning id into v_property;
    insert into public.activity_logs (organization_id, type, message, property_id, metadata) values (p_org, 'team', 'Demo property added during workspace setup', v_property, jsonb_build_object('synthetic', true));
  end loop;
  insert into public.inventory (organization_id, property_id, product_id, quantity, min_threshold, daily_usage)
    select p_org, pr.id, p.id, 8, 4, 1 from public.properties pr cross join public.products p where pr.organization_id = p_org and p.organization_id = p_org;
  for v_property in select id from public.properties where organization_id = p_org order by code limit 10 loop
    insert into public.restock_requests (organization_id, property_id, status, priority, expected_delivery) values (p_org, v_property, 'pending', 'normal', now() + interval '3 days') returning id into v_request;
    select id into v_product from public.products where organization_id = p_org order by sku limit 1;
    insert into public.restock_request_items (request_id, product_id, quantity, unit_cost) select v_request, id, 4, unit_cost from public.products where id = v_product.id;
  end loop;
end $$;
revoke all on function public.seed_demo_workspace(uuid) from public;
grant execute on function public.seed_demo_workspace(uuid) to authenticated;
