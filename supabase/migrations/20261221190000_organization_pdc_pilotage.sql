-- Pilotage PDC entreprise : enveloppe annuelle + actions hors Byound.

create table if not exists public.organization_pdc_budgets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  amount_cents bigint not null default 0 check (amount_cents >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  unique (organization_id, year)
);

create table if not exists public.organization_pdc_external_actions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  title text not null,
  amount_cents bigint not null check (amount_cents >= 0),
  funding text not null default 'pdc' check (funding in ('pdc', 'opco')),
  participants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid
);

create index if not exists organization_pdc_external_org_year_idx
  on public.organization_pdc_external_actions (organization_id, year);

alter table public.organization_pdc_budgets enable row level security;
alter table public.organization_pdc_external_actions enable row level security;

revoke all on table public.organization_pdc_budgets from public, anon, authenticated;
revoke all on table public.organization_pdc_external_actions from public, anon, authenticated;
grant select, insert, update, delete on table public.organization_pdc_budgets to service_role;
grant select, insert, update, delete on table public.organization_pdc_external_actions to service_role;
