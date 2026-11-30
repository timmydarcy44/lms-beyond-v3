-- Points mensuels, fil d'échanges, aide, why manager. Même tables que l'onglet RH.

alter table public.employee_missions
  add column if not exists manager_why text,
  add column if not exists proof_required boolean not null default false,
  add column if not exists unit text,
  add column if not exists decided_at date,
  add column if not exists manager_name text,
  add column if not exists last_update_at timestamptz,
  add column if not exists last_update_value numeric,
  add column if not exists last_update_period text;

alter table public.employees
  add column if not exists interview_prep text,
  add column if not exists interview_prep_at timestamptz;

create table if not exists public.employee_follow_thread (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null references public.employees (id) on delete cascade,
  mission_id uuid references public.employee_missions (id) on delete cascade,
  kind text not null check (kind in ('update', 'reply', 'help', 'help_resolved')),
  author_role text not null check (author_role in ('employee', 'manager')),
  author_label text,
  body text,
  value numeric,
  period_label text,
  file_name text,
  file_path text,
  link_url text,
  help_type text,
  help_status text,
  resolved_at timestamptz,
  resolved_by_label text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists employee_follow_thread_mission_idx
  on public.employee_follow_thread (mission_id, created_at desc);

alter table public.employee_follow_thread enable row level security;
grant all on public.employee_follow_thread to service_role;
