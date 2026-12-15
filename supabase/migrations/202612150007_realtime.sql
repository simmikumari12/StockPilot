alter table public.inventory replica identity full;
alter table public.stock_reports replica identity full;
alter table public.restock_requests replica identity full;
alter table public.purchase_orders replica identity full;
alter table public.notifications replica identity full;
alter table public.activity_logs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.inventory, public.stock_reports, public.restock_requests, public.purchase_orders, public.notifications, public.activity_logs;
exception when duplicate_object then null;
end $$;
