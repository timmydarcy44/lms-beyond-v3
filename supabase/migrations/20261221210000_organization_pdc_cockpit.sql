-- Historique d’enveloppe PDC + champs des actions hors Byound (durée, organisme, date, statut, autre financement).

alter table public.organization_pdc_external_actions
  drop constraint if exists organization_pdc_external_actions_funding_check;

alter table public.organization_pdc_external_actions
  add constraint organization_pdc_external_actions_funding_check
  check (funding in ('pdc', 'opco', 'other'));

alter table public.organization_pdc_external_actions
  add column if not exists duration_minutes integer check (duration_minutes is null or duration_minutes > 0);

alter table public.organization_pdc_external_actions
  add column if not exists organism text;

alter table public.organization_pdc_external_actions
  add column if not exists scheduled_at date;

alter table public.organization_pdc_external_actions
  add column if not exists status text not null default 'realized'
  check (status in ('planned', 'realized'));

create table if not exists public.organization_pdc_budget_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  amount_cents bigint not null check (amount_cents >= 0),
  previous_amount_cents bigint,
  actor_user_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists organization_pdc_budget_events_org_year_idx
  on public.organization_pdc_budget_events (organization_id, year, created_at desc);

alter table public.organization_pdc_budget_events enable row level security;
revoke all on table public.organization_pdc_budget_events from public, anon, authenticated;
grant select, insert on table public.organization_pdc_budget_events to service_role;
