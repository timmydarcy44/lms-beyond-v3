-- Un compte client peut être supprimé depuis Control : les dossiers formation
-- (et leurs pièces en cascade) partent avec l'organisation.

do $$
declare
  rec record;
begin
  for rec in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.formation_dossiers'::regclass
      and c.confrelid = 'public.organizations'::regclass
      and c.contype = 'f'
  loop
    execute format('alter table public.formation_dossiers drop constraint %I', rec.conname);
  end loop;
end $$;

alter table public.formation_dossiers
  add constraint formation_dossiers_organization_id_fkey
  foreign key (organization_id)
  references public.organizations (id)
  on delete cascade;

create or replace function public.staff_delete_organization(p_org_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.formation_dossiers where organization_id = p_org_id;
  delete from public.organizations where id = p_org_id;
end;
$$;

revoke all on function public.staff_delete_organization(uuid) from public;
grant execute on function public.staff_delete_organization(uuid) to service_role;
