-- Champs de compte rendu sur les rendez-vous d’agenda.
alter table public.agenda_events
  add column if not exists needs text;

alter table public.agenda_events
  add column if not exists next_step text;

alter table public.agenda_events
  add column if not exists present_ids uuid[] not null default '{}';

alter table public.agenda_events
  add column if not exists present_other text;
