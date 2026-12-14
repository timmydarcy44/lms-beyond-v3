-- Garantit un flag unique par org + clé (l’upsert Super en dépend).
delete from public.organization_features a
using public.organization_features b
where a.org_id = b.org_id
  and a.feature_key = b.feature_key
  and a.ctid > b.ctid;

create unique index if not exists organization_features_org_id_feature_key_uidx
  on public.organization_features (org_id, feature_key);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'organization_features' and column_name = 'created_at'
  ) then
    alter table public.organization_features alter column created_at set default now();
    update public.organization_features set created_at = now() where created_at is null;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'organization_features' and column_name = 'updated_at'
  ) then
    alter table public.organization_features alter column updated_at set default now();
    update public.organization_features set updated_at = now() where updated_at is null;
  end if;
end $$;
