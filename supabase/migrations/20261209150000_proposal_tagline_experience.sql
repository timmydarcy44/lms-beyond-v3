begin;

alter table public.expert_formation_proposals
  add column if not exists tagline text,
  add column if not exists theme_experience text;

commit;
