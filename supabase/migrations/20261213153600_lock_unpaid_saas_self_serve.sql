-- Nouveaux comptes entreprise : SaaS fermé par défaut (RH / LMS / Recruitment).
-- Les organisations déjà en base avant le 13/12/2026 restent ouvertes.
alter table public.organizations
  add column if not exists saas_access boolean;

update public.organizations
set saas_access = true
where saas_access is null
  and created_at < timestamptz '2026-12-13 00:00:00+00';

update public.organizations
set saas_access = false
where edge_offer is null
  and created_at >= timestamptz '2026-12-13 00:00:00+00';

update public.organizations o
set saas_access = false
from public.profiles p
where p.company_id = o.id
  and lower(p.email) = lower('timmydarcy44+jessicadarcy@gmail.com');

update public.organizations
set saas_access = true
where saas_access is null;

alter table public.organizations
  alter column saas_access set default false;

alter table public.organizations
  alter column saas_access set not null;
