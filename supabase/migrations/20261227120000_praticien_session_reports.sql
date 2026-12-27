-- Compte rendu de séance et absences (no-show) pour l’espace praticien.

alter table public.expert_care_clients
  add column if not exists no_show_count integer not null default 0;

create table if not exists public.expert_care_session_reports (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null,
  client_id uuid not null references public.expert_care_clients(id) on delete cascade,
  source_id text not null,
  starts_at timestamptz not null,
  report text not null default '',
  no_show boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (expert_id, source_id)
);

create index if not exists expert_care_session_reports_client_idx
  on public.expert_care_session_reports (expert_id, client_id, starts_at desc);

alter table public.expert_care_session_reports enable row level security;

drop policy if exists expert_care_session_reports_owner on public.expert_care_session_reports;
create policy expert_care_session_reports_owner
  on public.expert_care_session_reports
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );
