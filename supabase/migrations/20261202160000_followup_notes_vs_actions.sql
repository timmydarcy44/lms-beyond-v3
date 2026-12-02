-- Distingue note (pense-bête, sans rappel) et action datée (rappel J-1 / J).

alter table public.crm_pipeline_deal_actions
  add column if not exists entry_kind text,
  add column if not exists due_date date,
  add column if not exists done_at timestamptz;

update public.crm_pipeline_deal_actions
set entry_kind = case when action_type = 'note' then 'note' else 'action' end
where entry_kind is null;

alter table public.crm_pipeline_deal_actions
  alter column entry_kind set default 'action';

alter table public.crm_pipeline_deal_actions
  drop constraint if exists crm_pipeline_deal_actions_entry_kind_check;
alter table public.crm_pipeline_deal_actions
  add constraint crm_pipeline_deal_actions_entry_kind_check
  check (entry_kind in ('note', 'action'));

-- Une note n’a jamais d’échéance.
update public.crm_pipeline_deal_actions
set due_date = null
where entry_kind = 'note' and due_date is not null;

alter table public.crm_pipeline_prescripteur_actions
  add column if not exists entry_kind text,
  add column if not exists due_date date,
  add column if not exists done_at timestamptz;

update public.crm_pipeline_prescripteur_actions
set entry_kind = case when action_type = 'note' then 'note' else 'action' end
where entry_kind is null;

alter table public.crm_pipeline_prescripteur_actions
  alter column entry_kind set default 'action';

alter table public.crm_pipeline_prescripteur_actions
  drop constraint if exists crm_pipeline_prescripteur_actions_entry_kind_check;
alter table public.crm_pipeline_prescripteur_actions
  add constraint crm_pipeline_prescripteur_actions_entry_kind_check
  check (entry_kind in ('note', 'action'));

update public.crm_pipeline_prescripteur_actions
set due_date = null
where entry_kind = 'note' and due_date is not null;

alter table public.crm_pipeline_prescripteurs
  add column if not exists next_action_date date;

create table if not exists public.org_followups (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  entry_kind text not null default 'note' check (entry_kind in ('note', 'action')),
  body text not null,
  due_date date,
  done_at timestamptz,
  owner_email text,
  created_by_email text,
  created_at timestamptz not null default now()
);

create index if not exists org_followups_org_idx
  on public.org_followups (org_id, created_at desc);
create index if not exists org_followups_due_idx
  on public.org_followups (due_date)
  where entry_kind = 'action' and done_at is null and due_date is not null;

alter table public.org_followups enable row level security;
drop policy if exists org_followups_staff on public.org_followups;
create policy org_followups_staff on public.org_followups
  for all
  using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

create table if not exists public.staff_notifications (
  id uuid primary key default gen_random_uuid(),
  owner_email text not null,
  title text not null,
  body text,
  href text,
  due_date date,
  wave text check (wave is null or wave in ('eve', 'day')),
  source text not null,
  source_id text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (source, source_id, wave, due_date)
);

create index if not exists staff_notifications_owner_idx
  on public.staff_notifications (owner_email, created_at desc);

alter table public.staff_notifications enable row level security;
drop policy if exists staff_notifications_staff on public.staff_notifications;
create policy staff_notifications_staff on public.staff_notifications
  for all
  using (public.is_byound_staff(auth.uid()))
  with check (public.is_byound_staff(auth.uid()));

comment on column public.crm_pipeline_deal_actions.entry_kind is
  'note = pense-bête sans rappel ; action = journal ou tâche datée.';
comment on column public.org_followups.entry_kind is
  'note = post-it ; action = à faire à une date, rappel J-1 et J.';
