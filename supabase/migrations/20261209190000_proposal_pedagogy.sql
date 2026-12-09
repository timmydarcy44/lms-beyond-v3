begin;

alter table public.expert_formation_proposals
  add column if not exists pedagogy jsonb;

commit;
