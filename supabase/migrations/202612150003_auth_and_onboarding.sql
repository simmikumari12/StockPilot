create or replace function public.create_organization_with_owner(p_name text, p_display_name text, p_seed_demo boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_slug text; v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if length(trim(p_name)) < 2 or length(trim(p_display_name)) < 2 then raise exception 'invalid organization or profile name'; end if;
  v_slug := regexp_replace(lower(trim(p_name)), '[^a-z0-9]+', '-', 'g') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  insert into public.organizations (name, slug, created_by) values (trim(p_name), v_slug, v_user) returning id into v_org;
  insert into public.organization_members (organization_id, user_id, role) values (v_org, v_user, 'owner');
  insert into public.profiles (user_id, display_name, email) select v_user, trim(p_display_name), coalesce(email, '') from auth.users where id = v_user
  on conflict (user_id) do update set display_name = excluded.display_name;
  insert into public.organization_settings (organization_id) values (v_org);
  if p_seed_demo then perform public.seed_demo_workspace(v_org); end if;
  return v_org;
end $$;
revoke all on function public.create_organization_with_owner(text, text, boolean) from public;
grant execute on function public.create_organization_with_owner(text, text, boolean) to authenticated;
