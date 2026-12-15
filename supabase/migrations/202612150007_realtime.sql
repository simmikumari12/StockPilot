alter table public.inventory replica identity full;
alter table public.stock_reports replica identity full;
alter table public.restock_requests replica identity full;
alter table public.purchase_orders replica identity full;
alter table public.notifications replica identity full;
alter table public.activity_logs replica identity full;
do $$
declare
  v_table text;
begin
  foreach v_table in array array['inventory','stock_reports','restock_requests','purchase_orders','notifications','activity_logs'] loop
    if not exists (
      select 1
      from pg_catalog.pg_publication p
      join pg_catalog.pg_publication_rel pr on pr.prpubid = p.oid
      join pg_catalog.pg_class c on c.oid = pr.prrelid
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where p.pubname = 'supabase_realtime'
        and n.nspname = 'public'
        and c.relname = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end $$;
