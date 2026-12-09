-- Catalogue OF + demandes d’avis formateur.

begin;

alter table public.expert_formation_proposals
  add column if not exists catalog_course_id uuid;

create table if not exists public.expert_review_requests (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null,
  token text not null unique,
  client_name text not null,
  client_email text not null,
  mission_label text,
  status text not null default 'sent' check (status in ('sent', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists expert_review_requests_expert_idx
  on public.expert_review_requests (expert_id, created_at desc);

alter table public.expert_review_requests enable row level security;

commit;
