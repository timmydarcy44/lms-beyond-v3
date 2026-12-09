-- Programme structuré des propositions formateur (sections / chapitres / sous-chapitres).

begin;

alter table public.expert_formation_proposals
  add column if not exists program_structure jsonb not null default '[]'::jsonb;

comment on column public.expert_formation_proposals.program_structure is
  'Outline pédagogique : sections, chapitres, sous-chapitres. Durée indicative 1–5 jours × 2000 € HT.';

commit;
