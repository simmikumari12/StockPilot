create or replace function public.validate_qr_token(p_token text)
returns table (property_id uuid, organization_id uuid) language sql security definer set search_path = public as $$
  select property_id, organization_id from public.property_qr_tokens where token_hash = encode(pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null and (expires_at is null or expires_at > now());
$$;
revoke all on function public.validate_qr_token(text) from public;
grant execute on function public.validate_qr_token(text) to anon, authenticated;

create or replace function public.process_stock_report(p_token text, p_report jsonb, p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_target record; v_report_id uuid; v_item jsonb; v_product uuid; v_qty integer; v_existing public.inventory; v_kind text; v_applied integer := 0;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 12 then raise exception 'idempotency key required'; end if;
  if exists (select 1 from public.stock_reports where idempotency_key = p_idempotency_key) then return jsonb_build_object('duplicate', true); end if;
  select * into v_target from public.validate_qr_token(p_token) limit 1;
  if v_target.property_id is null then raise exception 'invalid or expired reporting token'; end if;
  insert into public.stock_reports (organization_id, property_id, submitted_by, method, source, transcript, notes, idempotency_key)
  values (v_target.organization_id, v_target.property_id, case when auth.uid() is not null then auth.uid() else null end, coalesce(p_report->>'method','typed'), 'qr', coalesce(p_report->>'transcript',''), coalesce(p_report->>'notes',''), p_idempotency_key) returning id into v_report_id;
  for v_item in select * from jsonb_array_elements(coalesce(p_report->'items','[]'::jsonb)) loop
    v_kind := coalesce(v_item->>'kind','unknown'); v_qty := nullif(v_item->>'quantity','')::integer; v_product := nullif(v_item->>'product_id','')::uuid;
    if v_kind = 'unknown' or (v_kind in ('remaining','requested','out') and v_qty is null) or (v_qty is not null and v_qty < 0) then raise exception 'invalid report item'; end if;
    insert into public.stock_report_items (report_id, product_id, name, kind, quantity, unit, confidence) values (v_report_id, v_product, coalesce(v_item->>'name','Unknown item'), v_kind, v_qty, coalesce(v_item->>'unit',''), coalesce((v_item->>'confidence')::numeric,0));
    if v_kind = 'remaining' and v_product is not null then
      select * into v_existing from public.inventory where property_id = v_target.property_id and product_id = v_product for update;
      if v_existing.id is not null then update public.inventory set quantity = v_qty, last_updated = now() where id = v_existing.id; v_applied := v_applied + 1; insert into public.inventory_transactions (organization_id, inventory_id, property_id, product_id, previous_quantity, new_quantity, quantity_delta, reason, source_report_id) values (v_target.organization_id, v_existing.id, v_existing.property_id, v_existing.product_id, v_existing.quantity, v_qty, v_qty-v_existing.quantity, 'staff stock report', v_report_id); end if;
    end if;
  end loop;
  update public.property_qr_tokens set last_used_at = now() where token_hash = encode(pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')), 'hex');
  insert into public.activity_logs (organization_id, actor_id, type, message, property_id, metadata) values (v_target.organization_id, auth.uid(), 'report', 'Stock report submitted from property QR code', v_target.property_id, jsonb_build_object('report_id',v_report_id));
  return jsonb_build_object('report_id',v_report_id,'inventory_updates',v_applied);
end $$;
revoke all on function public.process_stock_report(text, jsonb, text) from public;
grant execute on function public.process_stock_report(text, jsonb, text) to anon, authenticated;

create or replace function public.qr_reporting_context(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_target record; v_property record; v_products jsonb;
begin
  select * into v_target from public.validate_qr_token(p_token) limit 1;
  if v_target.property_id is null then raise exception 'invalid or expired reporting token'; end if;
  select id, code, name, neighborhood, image_url into v_property from public.properties where id = v_target.property_id and active;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'unit',p.unit,'unit_plural',p.unit_plural,'aliases',p.aliases) order by p.name),'[]'::jsonb) into v_products from public.products p where p.organization_id = v_target.organization_id;
  return jsonb_build_object('property', to_jsonb(v_property), 'products', v_products);
end $$;
revoke all on function public.qr_reporting_context(text) from public;
grant execute on function public.qr_reporting_context(text) to anon, authenticated;
