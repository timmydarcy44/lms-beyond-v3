-- Gabarit de positionnement porté par le cursus (celui qu’on envoie depuis la fiche).
begin;

alter table public.school_curricula
  add column if not exists positionnement_title text,
  add column if not exists positionnement_questions jsonb not null default '[]'::jsonb;

alter table public.cfa_positionnement_attempts
  add column if not exists curriculum_id uuid references public.school_curricula (id) on delete set null;

commit;
