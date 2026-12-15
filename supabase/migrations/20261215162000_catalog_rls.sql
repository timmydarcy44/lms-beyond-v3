-- catalog_access : lecture de ses propres lignes ; écriture serveur uniquement.
-- catalog_items : lecture des éléments actifs (vitrine) uniquement.
-- Réversible : 20261215162000_catalog_rls.down.sql

drop policy if exists catalog_items_public_read on public.catalog_items;
drop policy if exists catalog_items_service_all on public.catalog_items;
drop policy if exists catalog_items_authenticated_all on public.catalog_items;
drop policy if exists catalog_access_select_user on public.catalog_access;
drop policy if exists catalog_access_service_all on public.catalog_access;
drop policy if exists catalog_access_all on public.catalog_access;

create policy catalog_items_published_read
  on public.catalog_items
  for select
  to anon, authenticated
  using (is_active = true);

create policy catalog_access_own_read
  on public.catalog_access
  for select
  to authenticated
  using (user_id = auth.uid());

revoke insert, update, delete, truncate on public.catalog_items from anon, authenticated, public;
revoke insert, update, delete, truncate on public.catalog_access from anon, authenticated, public;
grant select on public.catalog_items to anon, authenticated;
grant select on public.catalog_access to authenticated;
revoke all on public.catalog_access from anon;
