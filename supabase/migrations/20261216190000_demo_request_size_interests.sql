-- Demandes de démo (crm_pipeline_deals, source = demo) : effectif et centres d’intérêt.

alter table public.crm_pipeline_deals
  add column if not exists company_size text;

alter table public.crm_pipeline_deals
  add column if not exists interests text[];

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'crm_pipeline_deals_company_size_check'
  ) then
    alter table public.crm_pipeline_deals
      add constraint crm_pipeline_deals_company_size_check
      check (company_size is null or company_size in ('1-10', '11-49', '50-249', '250+'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'crm_pipeline_deals_interests_check'
  ) then
    alter table public.crm_pipeline_deals
      add constraint crm_pipeline_deals_interests_check
      check (
        interests is null
        or interests <@ array[
          'former-equipes',
          'suivre-competences',
          'recruter-alternant',
          'creer-formations'
        ]::text[]
      );
  end if;
end
$$;
