-- Fiche tuteur Control : champs de conformité, notes internes, relances, docs partagés.

alter table public.company_tutors
  add column if not exists phone text,
  add column if not exists availability text,
  add column if not exists preferred_channel text,
  add column if not exists qualification_level text,
  add column if not exists experience_years integer,
  add column if not exists conditions_verified_at timestamptz,
  add column if not exists tutor_training_completed_at timestamptz,
  add column if not exists is_test boolean not null default false;

comment on column public.company_tutors.preferred_channel is
  'Canal préféré : phone | email | visio.';

-- Notes internes Byound : jamais exposées au dashboard tuteur (pas de policy SELECT authenticated).
create table if not exists public.tutor_staff_notes (
  id uuid primary key default gen_random_uuid(),
  tutor_user_id uuid not null references public.profiles (id) on delete cascade,
  company_tutor_id uuid references public.company_tutors (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'internal' check (kind in ('internal', 'call')),
  body text not null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists tutor_staff_notes_tutor_idx
  on public.tutor_staff_notes (tutor_user_id, occurred_at desc);

alter table public.tutor_staff_notes enable row level security;

-- Relances staff → tuteur (métadonnées, pas une copie des tâches).
create table if not exists public.tutor_task_reminders (
  id uuid primary key default gen_random_uuid(),
  tutor_user_id uuid not null references public.profiles (id) on delete cascade,
  task_kind text not null,
  task_id text not null,
  channel text not null default 'email_inapp',
  sent_at timestamptz not null default now(),
  sent_by uuid references public.profiles (id) on delete set null
);

create index if not exists tutor_task_reminders_task_idx
  on public.tutor_task_reminders (tutor_user_id, task_kind, task_id, sent_at desc);

alter table public.tutor_task_reminders enable row level security;

-- Documents individuels partagés avec le tuteur (CERFA, convention, attestation…).
create table if not exists public.tutor_shared_documents (
  id uuid primary key default gen_random_uuid(),
  tutor_user_id uuid not null references public.profiles (id) on delete cascade,
  company_tutor_id uuid references public.company_tutors (id) on delete set null,
  kind text not null default 'other'
    check (kind in ('cerfa', 'convention', 'guide', 'attestation', 'other')),
  title text not null,
  status_label text,
  storage_path text,
  storage_bucket text not null default 'cfa-applications',
  opened_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists tutor_shared_documents_tutor_idx
  on public.tutor_shared_documents (tutor_user_id, created_at desc);

alter table public.tutor_shared_documents enable row level security;

drop policy if exists tutor_shared_documents_self_select on public.tutor_shared_documents;
create policy tutor_shared_documents_self_select on public.tutor_shared_documents
  for select to authenticated
  using (tutor_user_id = auth.uid());

drop policy if exists tutor_shared_documents_self_update_open on public.tutor_shared_documents;
create policy tutor_shared_documents_self_update_open on public.tutor_shared_documents
  for update to authenticated
  using (tutor_user_id = auth.uid())
  with check (tutor_user_id = auth.uid());

-- Consentement apprenant pour évoquer la RQTH auprès du tuteur / entreprise.
alter table public.disability_cases
  add column if not exists rqth_share_consent_at timestamptz,
  add column if not exists rqth_share_consent_by uuid references public.profiles (id) on delete set null;

alter table public.disability_accommodations
  add column if not exists shared_with_tutor_at timestamptz;
