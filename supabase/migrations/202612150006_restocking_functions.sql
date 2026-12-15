create or replace function public.deliver_purchase_order(p_purchase_order_id uuid, p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_po public.purchase_orders; v_item record; v_inv public.inventory;
begin
  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 12 then raise exception 'idempotency key required'; end if;
  select * into v_po from public.purchase_orders where id = p_purchase_order_id for update;
  if v_po.id is null or not public.is_org_member(v_po.organization_id, array['owner','admin','operations_manager']::public.member_role[]) then raise exception 'not authorized'; end if;
  if v_po.status = 'delivered' then return jsonb_build_object('duplicate',true); end if;
  if exists (select 1 from public.inventory_transactions where purchase_order_id = v_po.id and idempotency_key = p_idempotency_key) then return jsonb_build_object('duplicate',true); end if;
  update public.purchase_orders set status='delivered', delivered_at=now() where id=v_po.id;
  update public.restock_requests set status='delivered', delivered_at=now(), inventory_applied=true where id=v_po.request_id;
  for v_item in select * from public.purchase_order_items where purchase_order_id = v_po.id loop
    select * into v_inv from public.inventory where property_id=(select property_id from public.restock_requests where id=v_po.request_id) and product_id=v_item.product_id for update;
    if v_inv.id is not null then update public.inventory set quantity=quantity+v_item.quantity,last_updated=now() where id=v_inv.id; insert into public.inventory_transactions (organization_id,inventory_id,property_id,product_id,previous_quantity,new_quantity,quantity_delta,reason,purchase_order_id,idempotency_key) values (v_po.organization_id,v_inv.id,v_inv.property_id,v_inv.product_id,v_inv.quantity,v_inv.quantity+v_item.quantity,v_item.quantity,'delivered purchase order',v_po.id,p_idempotency_key); end if;
  end loop;
  insert into public.activity_logs (organization_id,actor_id,type,message,metadata) values (v_po.organization_id,auth.uid(),'delivery','Purchase order delivered',jsonb_build_object('purchase_order_id',v_po.id));
  return jsonb_build_object('purchase_order_id',v_po.id,'status','delivered');
end $$;
revoke all on function public.deliver_purchase_order(uuid,text) from public;
grant execute on function public.deliver_purchase_order(uuid,text) to authenticated;
