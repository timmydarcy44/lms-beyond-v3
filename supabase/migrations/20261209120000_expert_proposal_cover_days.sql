-- Durée choisie par l’expert (1–5 j, 2 j conseillés), cover et slug public.

begin;

alter table public.expert_formation_proposals
  add column if not exists cover_url text,
  add column if not exists public_slug text,
  add column if not exists duration_days integer;

alter table public.expert_formation_proposals
  drop constraint if exists expert_formation_proposals_duration_days_chk;
alter table public.expert_formation_proposals
  add constraint expert_formation_proposals_duration_days_chk
  check (duration_days is null or (duration_days >= 1 and duration_days <= 5));

create unique index if not exists expert_formation_proposals_public_slug_uidx
  on public.expert_formation_proposals (public_slug)
  where public_slug is not null;

comment on column public.expert_formation_proposals.duration_days is
  'Nombre de journées choisi par l’expert. Tarif interne = duration_days × 2000 € HT.';
comment on column public.expert_formation_proposals.cover_url is
  'Image de couverture publique, fournie par l’expert.';
comment on column public.expert_formation_proposals.public_slug is
  'URL /experts/{expert}/formations/{slug}.';

commit;
