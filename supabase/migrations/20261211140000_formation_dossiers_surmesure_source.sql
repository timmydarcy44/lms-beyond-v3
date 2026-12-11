begin;

alter table public.formation_dossiers
  drop constraint if exists formation_dossiers_source_check;

alter table public.formation_dossiers
  add constraint formation_dossiers_source_check
  check (source in ('deal_won', 'manual', 'site_request', 'dashboard_request', 'surmesure_request'));

commit;
