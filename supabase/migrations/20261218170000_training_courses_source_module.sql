-- Fiches CMS « module » (même table que le catalogue, hors site public).

alter table public.training_courses
  drop constraint if exists training_courses_source_check;

alter table public.training_courses
  add constraint training_courses_source_check
  check (source in ('catalogue', 'surmesure', 'module'));
