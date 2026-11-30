-- Suivi RH v2 (idempotent) : crée les tables manquantes puis étend le schéma.

create table if not exists public.employee_hr_documents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  organization_id uuid not null,
  document_type text not null,
  title text not null,
  document_date date,
  notes text,
  file_url text,
  file_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists employee_hr_documents_employee_idx
  on public.employee_hr_documents (employee_id, document_date desc);

alter table public.employee_hr_documents enable row level security;
drop policy if exists employee_hr_documents_service on public.employee_hr_documents;
create policy employee_hr_documents_service on public.employee_hr_documents
  for all using (true) with check (true);
grant select, insert, update, delete on public.employee_hr_documents to authenticated;
grant all on public.employee_hr_documents to service_role;

alter table public.employee_hr_documents
  drop constraint if exists employee_hr_documents_document_type_check;
alter table public.employee_hr_documents
  add constraint employee_hr_documents_document_type_check
  check (
    document_type in (
      'entretien_individuel',
      'bilan_annuel',
      'autre',
      'entretien_annuel',
      'entretien_parcours',
      'point_etape',
      'entretien_importe',
      'entretien_professionnel'
    )
  );

alter table public.employees
  add column if not exists hire_date date,
  add column if not exists phone text,
  add column if not exists midcareer_medical_visit_date date;

alter table public.organizations
  add column if not exists professional_interview_period_years integer;

update public.organizations
set professional_interview_period_years = 4
where professional_interview_period_years is null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'organizations_professional_interview_period_years_check'
  ) then
    alter table public.organizations
      add constraint organizations_professional_interview_period_years_check
      check (professional_interview_period_years between 1 and 4);
  end if;
end $$;

alter table public.organizations
  alter column professional_interview_period_years set default 4;

create table if not exists public.employee_missions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null references public.employees (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  title text not null,
  description text,
  due_date date,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists employee_missions_employee_idx
  on public.employee_missions (employee_id, status);

alter table public.employee_missions enable row level security;
grant all on public.employee_missions to service_role;

alter table public.employee_missions
  add column if not exists kind text not null default 'mission',
  add column if not exists progress_pct integer,
  add column if not exists metric_label text,
  add column if not exists start_value numeric,
  add column if not exists current_value numeric,
  add column if not exists target_value numeric,
  add column if not exists deliverable text,
  add column if not exists visible_to_employee boolean not null default true,
  add column if not exists checkpoint_months integer,
  add column if not exists source_interview_id uuid,
  add column if not exists decided_at_interview_id uuid,
  add column if not exists skill_labels text[] not null default '{}',
  add column if not exists formation_id text,
  add column if not exists external_org text,
  add column if not exists modules_done integer,
  add column if not exists modules_total integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'employee_missions_kind_check'
  ) then
    alter table public.employee_missions
      add constraint employee_missions_kind_check
      check (kind in ('objective', 'mission', 'formation'));
  end if;
end $$;

create table if not exists public.hr_notes (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  author_id uuid not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hr_notes_employee_idx
  on public.hr_notes (employee_id, created_at desc);

alter table public.hr_notes enable row level security;
grant all on public.hr_notes to service_role;

create table if not exists public.employee_follow_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null references public.employees (id) on delete cascade,
  kind text not null,
  title text not null,
  description text,
  occurred_at date not null,
  author_label text,
  file_url text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists employee_follow_events_employee_idx
  on public.employee_follow_events (employee_id, occurred_at desc);

alter table public.employee_follow_events enable row level security;
grant all on public.employee_follow_events to service_role;

create table if not exists public.employee_follow_reminders (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  created_by uuid
);

create index if not exists employee_follow_reminders_employee_idx
  on public.employee_follow_reminders (employee_id, kind, sent_at desc);

alter table public.employee_follow_reminders enable row level security;
grant all on public.employee_follow_reminders to service_role;

create table if not exists public.employee_follow_imports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null references public.employees (id) on delete cascade,
  source text not null,
  raw_excerpt text,
  extracted_json jsonb,
  file_path text,
  created_by uuid,
  created_at timestamptz not null default now()
);

alter table public.employee_follow_imports enable row level security;
grant all on public.employee_follow_imports to service_role;

do $$
begin
  insert into storage.buckets (id, name, public)
  values ('hr-private', 'hr-private', false)
  on conflict (id) do nothing;
exception
  when undefined_table then null;
  when insufficient_privilege then null;
end $$;
