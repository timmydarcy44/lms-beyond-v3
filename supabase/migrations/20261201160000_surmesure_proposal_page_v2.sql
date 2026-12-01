-- Statuts RH (acceptée / refusée / expirée), validité, textes d’évaluation.

alter table public.training_courses
  add column if not exists proposal_valid_until timestamptz;

alter table public.training_courses
  add column if not exists proposal_accepted_at timestamptz;

alter table public.training_courses
  add column if not exists proposal_eval_before text;

alter table public.training_courses
  add column if not exists proposal_eval_during text;

alter table public.training_courses
  add column if not exists proposal_eval_after text;

alter table public.training_courses
  drop constraint if exists training_courses_proposal_status_check;

alter table public.training_courses
  add constraint training_courses_proposal_status_check
  check (
    proposal_status is null
    or proposal_status in (
      'draft',
      'proposed',
      'change_requested',
      'accepted',
      'refused',
      'expired'
    )
  );

comment on column public.training_courses.proposal_valid_until is
  'Date de fin de validité de la proposition RH. Null = pas de date affichée.';
comment on column public.training_courses.proposal_eval_before is
  'Modalité d’évaluation AVANT (ex. test de positionnement).';
comment on column public.training_courses.proposal_eval_during is
  'Modalité d’évaluation PENDANT.';
comment on column public.training_courses.proposal_eval_after is
  'Modalité d’évaluation APRÈS (ex. Open Badge).';
