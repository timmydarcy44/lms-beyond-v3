-- Tentatives de positionnement NTC/MEM/REM depuis la fiche apprenant.
begin;

create table if not exists public.cfa_positionnement_attempts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.cfa_applications (id) on delete cascade,
  profile_id uuid,
  titre text not null,
  access_token text not null unique,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists cfa_positionnement_application_idx
  on public.cfa_positionnement_attempts (application_id, created_at desc);

alter table public.cfa_positionnement_attempts enable row level security;
revoke all on public.cfa_positionnement_attempts from anon, authenticated, public;

commit;
