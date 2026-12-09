begin;

alter table public.expert_formation_proposals
  add column if not exists ai_review jsonb;

commit;
