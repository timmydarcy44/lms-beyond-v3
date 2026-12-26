-- Fiche client praticien : archive, type, invitation espace, journal de synthèse, RLS propriétaire.
-- Hébergement des résultats de tests (expert_care_responses) et des notes (expert_care_clients.notes) :
-- projet Supabase zmcefidiiqqppowymoqb (région à confirmer dans le dashboard Supabase / HDS).

alter table public.expert_care_clients
  add column if not exists archived_at timestamptz,
  add column if not exists client_kind text not null default 'adulte',
  add column if not exists space_invite_token_hash text,
  add column if not exists space_invite_sent_at timestamptz,
  add column if not exists space_invite_used_at timestamptz;

do $$
begin
  alter table public.expert_care_clients drop constraint if exists expert_care_clients_kind_check;
  alter table public.expert_care_clients
    add constraint expert_care_clients_kind_check
    check (client_kind in ('parent', 'adulte', 'entreprise'));
exception
  when others then null;
end $$;

create table if not exists public.expert_care_synthesis_log (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null,
  client_id uuid not null references public.expert_care_clients(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists expert_care_synthesis_log_client_idx
  on public.expert_care_synthesis_log (expert_id, client_id, created_at desc);

alter table public.expert_care_clients enable row level security;
alter table public.expert_care_invites enable row level security;
alter table public.expert_care_responses enable row level security;
alter table public.expert_care_invoices enable row level security;
alter table public.expert_care_synthesis_log enable row level security;

drop policy if exists expert_care_clients_owner on public.expert_care_clients;
create policy expert_care_clients_owner
  on public.expert_care_clients
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );

drop policy if exists expert_care_invites_owner on public.expert_care_invites;
create policy expert_care_invites_owner
  on public.expert_care_invites
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );

drop policy if exists expert_care_responses_owner on public.expert_care_responses;
create policy expert_care_responses_owner
  on public.expert_care_responses
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );

drop policy if exists expert_care_invoices_owner_strict on public.expert_care_invoices;
create policy expert_care_invoices_owner_strict
  on public.expert_care_invoices
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );

drop policy if exists expert_care_synthesis_log_owner on public.expert_care_synthesis_log;
create policy expert_care_synthesis_log_owner
  on public.expert_care_synthesis_log
  for all
  using (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  )
  with check (
    expert_id = auth.uid()
    or expert_id in (select id from public.experts where lower(email) = lower(coalesce(auth.jwt()->>'email', '')))
  );
