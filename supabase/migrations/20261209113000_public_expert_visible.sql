-- Un expert validé doit être lisible publiquement même si la fiche n’est pas encore 100 %.

begin;

update public.experts
set verified_at = coalesce(verified_at, now())
where review_status = 'approved'
  and verified_at is null;

drop view if exists public.public_expert_profiles;
create view public.public_expert_profiles as
select
  e.id,
  e.public_slug,
  e.first_name,
  e.last_name,
  e.headline,
  e.tagline,
  e.bio,
  e.bio_long,
  e.photo_url,
  e.avatar_url,
  e.specialties,
  e.formats_supported,
  e.regions,
  e.languages,
  e.approach_points,
  e.verified_at,
  e.is_certified_beyond,
  e.certification_status
from public.experts e
where (
    e.verified_at is not null
    or e.review_status = 'approved'
  )
  and coalesce(e.is_active, true);

grant select on public.public_expert_profiles to anon, authenticated;

comment on view public.public_expert_profiles is
  'Lecture publique : jamais daily_rate, e-mail, téléphone, adresse, price_eur, ni agenda.';

commit;
