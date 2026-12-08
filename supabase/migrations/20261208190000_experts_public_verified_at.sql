-- Condition de publication de la fiche formateur publique.
alter table public.experts
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by uuid;

create index if not exists experts_verified_at_idx
  on public.experts (verified_at)
  where verified_at is not null;

comment on column public.experts.verified_at is
  'Horodatage de validation Byound. Requis pour publier /experts/{slug}. Distinct de is_certified_beyond.';
