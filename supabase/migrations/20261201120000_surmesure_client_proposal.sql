-- Propositions Sur-mesure envoyées au dashboard RH (Formations → Proposition de formation).

alter table public.training_courses
  add column if not exists proposed_at timestamptz;

alter table public.training_courses
  add column if not exists proposed_by uuid references auth.users (id) on delete set null;

alter table public.training_courses
  add column if not exists proposal_status text;

alter table public.training_courses
  add column if not exists proposal_change_request text;

alter table public.training_courses
  add column if not exists proposal_change_requested_at timestamptz;

alter table public.training_courses
  add column if not exists proposal_change_requested_by uuid references auth.users (id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'training_courses_proposal_status_check'
  ) then
    alter table public.training_courses
      add constraint training_courses_proposal_status_check
      check (
        proposal_status is null
        or proposal_status in ('draft', 'proposed', 'change_requested')
      );
  end if;
end $$;

create index if not exists training_courses_proposed_org_idx
  on public.training_courses (organization_id, proposed_at desc)
  where source = 'surmesure' and proposed_at is not null;

comment on column public.training_courses.proposed_at is
  'Date à laquelle le staff a proposé la fiche Sur-mesure au dashboard RH.';
comment on column public.training_courses.proposal_status is
  'draft | proposed | change_requested — visibilité RH si proposed_at est renseigné.';
comment on column public.training_courses.proposal_change_request is
  'Dernier message de demande de modification envoyé par la RH.';

create table if not exists public.training_course_proposal_notes (
  id uuid primary key default gen_random_uuid(),
  training_course_id uuid not null references public.training_courses (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null check (kind in ('proposal', 'change_request')),
  message text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists training_course_proposal_notes_course_idx
  on public.training_course_proposal_notes (training_course_id, created_at desc);

alter table public.training_course_proposal_notes enable row level security;

comment on table public.training_course_proposal_notes is
  'Historique des envois de proposition et des demandes de modification RH.';
