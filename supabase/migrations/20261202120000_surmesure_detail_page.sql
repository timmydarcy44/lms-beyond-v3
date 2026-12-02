-- Hash du programme au dernier envoi RH (détecter un décalage client / staff).

alter table public.training_courses
  add column if not exists proposal_program_hash text;

comment on column public.training_courses.proposal_program_hash is
  'Empreinte du program_structure au moment de l’envoi / mise à jour de la proposition.';
