create or replace function public.adjust_inventory(p_inventory_id uuid, p_new_quantity integer, p_reason text, p_idempotency_key text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_item public.inventory; v_org uuid := auth.uid() is not null and (select organization_id from public.inventory where id = p_inventory_id); v_user uuid := auth.uid(); v_tx uuid;
begin
  if v_user is null or p_new_quantity < 0 or length(trim(p_reason)) = 0 then raise exception 'invalid inventory adjustment'; end if;
  if not public.is_org_member(v_org, array['owner','admin','operations_manager']::public.member_role[]) then raise exception 'not authorized'; end if;
  if p_idempotency_key is not null and exists (select 1 from public.inventory_transactions where organization_id = v_org and idempotency_key = p_idempotency_key) then return jsonb_build_object('duplicate', true); end if;
  select * into v_item from public.inventory where id = p_inventory_id for update;
  update public.inventory set quantity = p_new_quantity, last_updated = now() where id = p_inventory_id;
  insert into public.inventory_transactions (organization_id, inventory_id, property_id, product_id, previous_quantity, new_quantity, quantity_delta, reason, actor_id, idempotency_key)
  values (v_org, v_item.id, v_item.property_id, v_item.product_id, v_item.quantity, p_new_quantity, p_new_quantity - v_item.quantity, trim(p_reason), v_user, p_idempotency_key) returning id into v_tx;
  insert into public.activity_logs (organization_id, actor_id, type, message, property_id, product_id, metadata) values (v_org, v_user, 'inventory', trim(p_reason), v_item.property_id, v_item.product_id, jsonb_build_object('transaction_id', v_tx));
  return jsonb_build_object('inventory_id', v_item.id, 'previous_quantity', v_item.quantity, 'new_quantity', p_new_quantity, 'transaction_id', v_tx);
end $$;
revoke all on function public.adjust_inventory(uuid, integer, text, text) from public;
grant execute on function public.adjust_inventory(uuid, integer, text, text) to authenticated;
