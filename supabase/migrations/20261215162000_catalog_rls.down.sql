begin;

do $$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('catalog_items', 'catalog_access')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy catalog_items_public_read on public.catalog_items
  for select using (is_active = true);

create policy catalog_items_service_all on public.catalog_items
  for all using (true) with check (true);

create policy catalog_access_select_user on public.catalog_access
  for select using (user_id = auth.uid());

create policy catalog_access_service_all on public.catalog_access
  for all using (true) with check (true);

commit;
