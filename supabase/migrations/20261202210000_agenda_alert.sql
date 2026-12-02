-- Alerte J-1 / J pour les rendez-vous et actions créés depuis l’agenda.
alter table public.agenda_events
  add column if not exists alert boolean not null default true;

alter table public.agenda_events
  add column if not exists contact_email text;

alter table public.agenda_actions
  add column if not exists alert boolean not null default true;
