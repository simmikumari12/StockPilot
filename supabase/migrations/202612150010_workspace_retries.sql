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
  if coalesce(length(v_name),0) not between 2 and 120 or coalesce(length(v_display_name),0) < 2 then raise exception 'invalid organization or profile name'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text || ':' || v_name, 0));

  -- A successful RPC followed by a lost client response must be safe to retry.
  select id into v_org
  from public.organizations
  where created_by = v_user and name = v_name
  order by created_at desc
  limit 1;

  -- Retry only for a current owner. Never restore a previous role or reseed.
  if v_org is not null then
    if not exists (select 1 from public.organization_members
      where organization_id = v_org and user_id = v_user and status = 'active' and role = 'owner') then
      raise exception 'not authorized';
    end if;
    return v_org;
  end if;

  insert into public.organizations (name, slug, created_by)
    values (v_name, coalesce(nullif(trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g')), ''), 'workspace') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8), v_user)
    returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role, status)
  values (v_org, v_user, 'owner', 'active');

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
