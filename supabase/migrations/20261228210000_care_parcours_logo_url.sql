alter table public.care_experiences
  add column if not exists logo_url text;

alter table public.care_trainings
  add column if not exists logo_url text;
