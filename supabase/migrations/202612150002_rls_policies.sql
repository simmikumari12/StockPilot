create or replace function public.is_org_member(p_org uuid, p_roles public.member_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m where m.organization_id = p_org and m.user_id = auth.uid() and m.status = 'active' and (p_roles is null or m.role = any(p_roles)));
$$;
revoke all on function public.is_org_member(uuid, public.member_role[]) from public;
grant execute on function public.is_org_member(uuid, public.member_role[]) to authenticated;

create or replace function public.my_org_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.organization_members where user_id = auth.uid() and status = 'active';
$$;
revoke all on function public.my_org_ids() from public;
grant execute on function public.my_org_ids() to authenticated;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.properties enable row level security;
alter table public.property_assignments enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.stock_reports enable row level security;
alter table public.stock_report_items enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_products enable row level security;
alter table public.restock_requests enable row level security;
alter table public.restock_request_items enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;
alter table public.anomalies enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.organization_settings enable row level security;
alter table public.property_qr_tokens enable row level security;

create policy organizations_select on public.organizations for select to authenticated using (id in (select public.my_org_ids()));
create policy organizations_update on public.organizations for update to authenticated using (public.is_org_member(id, array['owner','admin']::public.member_role[])) with check (public.is_org_member(id, array['owner','admin']::public.member_role[]));
create policy profiles_self_select on public.profiles for select to authenticated using (user_id = auth.uid() or exists (select 1 from public.organization_members m where m.user_id = profiles.user_id and public.is_org_member(m.organization_id)));
create policy profiles_self_update on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_select on public.organization_members for select to authenticated using (public.is_org_member(organization_id));
create policy members_manage on public.organization_members for all to authenticated using (public.is_org_member(organization_id, array['owner','admin']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin']::public.member_role[]));

create or replace function public.protect_owner_membership() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner' or new.user_id <> old.user_id) then raise exception 'owner membership must be transferred explicitly'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger protect_owner_membership before update or delete on public.organization_members for each row execute function public.protect_owner_membership();

create policy properties_select
on public.properties
for select
to authenticated
using (
  public.is_org_member(organization_id)
  and (
    public.is_org_member(
      organization_id,
      array['owner','admin','operations_manager','viewer']
      ::public.member_role[]
    )
    or exists (
      select 1
      from public.property_assignments a
      where a.property_id = properties.id
      and a.user_id = auth.uid()
    )
  )
);
create policy properties_write on public.properties for all to authenticated using (public.is_org_member(organization_id, array['owner','admin']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin']::public.member_role[]));
create policy assignments_select on public.property_assignments for select to authenticated using (public.is_org_member(organization_id));
create policy assignments_manage on public.property_assignments for all to authenticated using (public.is_org_member(organization_id, array['owner','admin']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin']::public.member_role[]));

create policy org_data_select on public.product_categories for select to authenticated using (public.is_org_member(organization_id));
create policy org_data_manage on public.product_categories for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy products_select on public.products for select to authenticated using (public.is_org_member(organization_id));
create policy products_manage on public.products for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy inventory_select
on public.inventory
for select
to authenticated
using (
  public.is_org_member(organization_id)
  and (
    public.is_org_member(
      organization_id,
      array['owner','admin','operations_manager','viewer']
      ::public.member_role[]
    )
    or exists (
      select 1
      from public.property_assignments a
      where a.property_id = inventory.property_id
      and a.user_id = auth.uid()
    )
  )
);
create policy inventory_write on public.inventory for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy transactions_select on public.inventory_transactions for select to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager','viewer']::public.member_role[]));
create policy reports_select on public.stock_reports for select to authenticated using (public.is_org_member(organization_id) and (public.is_org_member(organization_id, array['owner','admin','operations_manager','viewer']::public.member_role[]) or submitted_by = auth.uid()));
create policy reports_manage on public.stock_reports for insert to authenticated with check (public.is_org_member(organization_id));
create policy report_items_select on public.stock_report_items for select to authenticated using (exists (select 1 from public.stock_reports r where r.id = report_id and public.is_org_member(r.organization_id)));
create policy suppliers_select on public.suppliers for select to authenticated using (public.is_org_member(organization_id));
create policy suppliers_manage on public.suppliers for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy supplier_products_select on public.supplier_products for select to authenticated using (public.is_org_member(organization_id));
create policy supplier_products_manage on public.supplier_products for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy restock_select on public.restock_requests for select to authenticated using (public.is_org_member(organization_id));
create policy restock_manage on public.restock_requests for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy restock_items_select on public.restock_request_items for select to authenticated using (exists (select 1 from public.restock_requests r where r.id = request_id and public.is_org_member(r.organization_id)));
create policy purchase_select on public.purchase_orders for select to authenticated using (public.is_org_member(organization_id));
create policy purchase_manage on public.purchase_orders for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy purchase_items_select on public.purchase_order_items for select to authenticated using (exists (select 1 from public.purchase_orders p where p.id = purchase_order_id and public.is_org_member(p.organization_id)));
create policy anomalies_select on public.anomalies for select to authenticated using (public.is_org_member(organization_id));
create policy anomalies_manage on public.anomalies for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid() and public.is_org_member(organization_id));
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy activity_select on public.activity_logs for select to authenticated using (public.is_org_member(organization_id));
create policy settings_select on public.organization_settings for select to authenticated using (public.is_org_member(organization_id));
create policy settings_manage on public.organization_settings for all to authenticated using (public.is_org_member(organization_id, array['owner','admin']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin']::public.member_role[]));
create policy qr_manage on public.property_qr_tokens for all to authenticated using (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[])) with check (public.is_org_member(organization_id, array['owner','admin','operations_manager']::public.member_role[]));

-- No client role can update audit records or membership roles through a direct update.
revoke update, delete on public.activity_logs from authenticated;
revoke update (role, user_id, organization_id) on public.organization_members from authenticated;
