-- Business plan Byound Control. Réalisé non stocké : calculé depuis factures et admissions.

alter table public.super_admins
  add column if not exists business_plan_can_edit boolean not null default true;

create table if not exists public.bp_exercices (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  starts_on date not null,
  ends_on date not null,
  vat_exempt_training boolean not null default true,
  status text not null default 'brouillon'
    check (status in ('brouillon', 'actif', 'clos')),
  created_at timestamptz not null default now(),
  constraint bp_exercices_range_chk check (ends_on > starts_on)
);

create table if not exists public.bp_hypotheses (
  id uuid primary key default gen_random_uuid(),
  exercice_id uuid not null references public.bp_exercices (id) on delete cascade,
  key text not null,
  label text not null,
  value numeric(14, 4) not null default 0,
  unit text not null default 'eur',
  comment text not null default '',
  unique (exercice_id, key)
);

create table if not exists public.bp_objectifs_mensuels (
  id uuid primary key default gen_random_uuid(),
  exercice_id uuid not null references public.bp_exercices (id) on delete cascade,
  month date not null,
  activity text not null,
  indicator text not null,
  value numeric(14, 4) not null default 0,
  unique (exercice_id, month, activity, indicator)
);

create table if not exists public.bp_charges (
  id uuid primary key default gen_random_uuid(),
  exercice_id uuid not null references public.bp_exercices (id) on delete cascade,
  label text not null,
  category text not null check (category in ('fixe', 'variable')),
  amount numeric(14, 2) not null default 0,
  periodicity text not null check (periodicity in ('mensuelle', 'annuelle', 'ponctuelle')),
  month date,
  status text not null default 'valide' check (status in ('valide', 'estimation')),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists bp_objectifs_exercice_idx on public.bp_objectifs_mensuels (exercice_id, month);
create index if not exists bp_charges_exercice_idx on public.bp_charges (exercice_id);

alter table public.bp_exercices enable row level security;
alter table public.bp_hypotheses enable row level security;
alter table public.bp_objectifs_mensuels enable row level security;
alter table public.bp_charges enable row level security;

drop policy if exists bp_exercices_staff on public.bp_exercices;
create policy bp_exercices_staff on public.bp_exercices
  for all using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

drop policy if exists bp_hypotheses_staff on public.bp_hypotheses;
create policy bp_hypotheses_staff on public.bp_hypotheses
  for all using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

drop policy if exists bp_objectifs_staff on public.bp_objectifs_mensuels;
create policy bp_objectifs_staff on public.bp_objectifs_mensuels
  for all using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

drop policy if exists bp_charges_staff on public.bp_charges;
create policy bp_charges_staff on public.bp_charges
  for all using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

insert into public.bp_exercices (label, starts_on, ends_on, vat_exempt_training, status)
select '29 sept. 2026 – 31 août 2027', '2026-09-29', '2027-08-31', true, 'brouillon'
where not exists (select 1 from public.bp_exercices where starts_on = '2026-09-29');

insert into public.bp_exercices (label, starts_on, ends_on, vat_exempt_training, status)
select 'Sept. 2027 – août 2028', '2027-09-01', '2028-08-31', true, 'actif'
where not exists (select 1 from public.bp_exercices where starts_on = '2027-09-01');
