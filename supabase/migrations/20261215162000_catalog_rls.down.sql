drop policy if exists catalog_items_published_read on public.catalog_items;
drop policy if exists catalog_access_own_read on public.catalog_access;

create policy catalog_items_public_read on public.catalog_items
  for select using (is_active = true);

create policy catalog_items_service_all on public.catalog_items
  for all using (true) with check (true);

create policy catalog_access_select_user on public.catalog_access
  for select using (user_id = auth.uid());

create policy catalog_access_service_all on public.catalog_access
  for all using (true) with check (true);
