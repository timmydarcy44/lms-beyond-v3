-- catalog_access : lecture de ses lignes (utilisateur ou organisation) ; écriture serveur uniquement.
-- catalog_items : visiteurs = éléments actifs ; connectés = actifs + déjà accordés.
begin;

alter table public.catalog_items enable row level security;
alter table public.catalog_access enable row level security;

do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('catalog_items', 'catalog_access')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Répond uniquement pour l'utilisateur connecté.
create or replace function public.is_member_of_org(target_org uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.org_memberships m
    where m.org_id = target_org and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_member_of_org(uuid) from public, anon;
grant execute on function public.is_member_of_org(uuid) to authenticated, service_role;

create policy catalog_access_own_or_org_read
  on public.catalog_access for select to authenticated
  using (
    user_id = auth.uid()
    or (organization_id is not null and public.is_member_of_org(organization_id))
  );

-- Règle séparée pour les visiteurs : elle ne doit pas toucher catalog_access.
create policy catalog_items_public_active_read
  on public.catalog_items for select to anon
  using (is_active = true);

create policy catalog_items_active_or_granted_read
  on public.catalog_items for select to authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.catalog_access a
      where a.catalog_item_id = catalog_items.id
        and a.access_status in ('purchased', 'manually_granted', 'free')
    )
  );

revoke all on public.catalog_items from anon, authenticated, public;
revoke all on public.catalog_access from anon, authenticated, public;
grant select on public.catalog_items to anon, authenticated;
grant select on public.catalog_access to authenticated;

commit;
