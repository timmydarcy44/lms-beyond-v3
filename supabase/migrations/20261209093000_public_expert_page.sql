-- Page publique formateur : colonnes, vue sans données privées, demandes d’intervention.

begin;

alter table public.experts
  add column if not exists tagline text,
  add column if not exists approach_points jsonb not null default '[]'::jsonb,
  add column if not exists languages text[] not null default '{}'::text[],
  add column if not exists public_slug text;

alter table public.experts
  drop constraint if exists experts_tagline_len;
alter table public.experts
  add constraint experts_tagline_len check (tagline is null or char_length(tagline) <= 160);

alter table public.experts
  drop constraint if exists experts_approach_points_len;
alter table public.experts
  add constraint experts_approach_points_len check (jsonb_typeof(approach_points) = 'array' and jsonb_array_length(approach_points) <= 3);

create unique index if not exists experts_public_slug_uidx
  on public.experts (public_slug)
  where public_slug is not null;

comment on column public.experts.tagline is 'Phrase d’accroche publique, 160 caractères max. Distinct de headline (titre).';
comment on column public.experts.public_slug is 'URL /experts/{slug}. Éditable uniquement par Super.';

-- Migre languages depuis le JSON d’inscription.
update public.experts e
set languages = coalesce((
  select array(
    select jsonb_array_elements_text(elem -> 'languages')
    from jsonb_array_elements(to_jsonb(e.references)) as elem
    where elem ->> '_type' = 'edge_registration_meta'
      and jsonb_typeof(elem -> 'languages') = 'array'
  )
), languages)
where coalesce(cardinality(languages), 0) = 0
  and e.references is not null;

-- Slug prénom-nom, suffixe -2, -3 si collision.
create or replace function public.byound_expert_slug_base(first_name text, last_name text)
returns text
language sql
immutable
as $$
  select nullif(
    trim(both '-' from regexp_replace(
      lower(translate(
        concat_ws('-', coalesce(first_name, ''), coalesce(last_name, '')),
        'àáâäãåçèéêëìíîïñòóôöõùúûüýÿÀÁÂÄÃÅÇÈÉÊËÌÍÎÏÑÒÓÔÖÕÙÚÛÜÝ’''',
        'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY'
      )),
      '[^a-z0-9]+', '-', 'g'
    )),
    ''
  );
$$;

do $$
declare
  rec record;
  base text;
  candidate text;
  n int;
begin
  for rec in
    select id, first_name, last_name
    from public.experts
    where public_slug is null
  loop
    base := public.byound_expert_slug_base(rec.first_name, rec.last_name);
    if base is null then
      base := 'expert-' || substr(replace(rec.id::text, '-', ''), 1, 8);
    end if;
    candidate := base;
    n := 2;
    while exists (select 1 from public.experts where public_slug = candidate and id <> rec.id) loop
      candidate := base || '-' || n::text;
      n := n + 1;
    end loop;
    update public.experts set public_slug = candidate where id = rec.id;
  end loop;
end $$;

alter table public.expert_formation_proposals
  add column if not exists duration_label text,
  add column if not exists domain text,
  add column if not exists indicative_price_ht numeric;

comment on column public.expert_formation_proposals.indicative_price_ht is 'Tarif public « à partir de », saisi uniquement par Super. Distinct de price_eur (interne).';
comment on column public.expert_formation_proposals.price_eur is 'Indication interne expert, jamais affichée publiquement.';

alter table public.expert_reviews
  add column if not exists published boolean not null default false,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid,
  add column if not exists session_id uuid,
  add column if not exists dossier_id uuid;

create table if not exists public.expert_intervention_requests (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts (id) on delete cascade,
  company text not null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text,
  need text not null,
  headcount text,
  period_label text,
  formation_title text,
  status text not null default 'nouvelle'
    check (status in ('nouvelle', 'en_cours', 'devis_envoye', 'close')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expert_intervention_requests_status_idx
  on public.expert_intervention_requests (status, created_at desc);

alter table public.expert_intervention_requests enable row level security;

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
where e.verified_at is not null
  and coalesce(e.is_active, true)
  and nullif(trim(e.first_name), '') is not null
  and nullif(trim(e.last_name), '') is not null
  and nullif(trim(e.headline), '') is not null
  and nullif(trim(e.tagline), '') is not null
  and (
    nullif(trim(e.bio), '') is not null
    or nullif(trim(coalesce(e.bio_long, '')), '') is not null
  )
  and coalesce(e.photo_url, e.avatar_url) is not null
  and jsonb_typeof(to_jsonb(e.specialties)) = 'array'
  and jsonb_array_length(to_jsonb(e.specialties)) > 0
  and jsonb_typeof(to_jsonb(e.formats_supported)) = 'array'
  and jsonb_array_length(to_jsonb(e.formats_supported)) > 0
  and jsonb_typeof(to_jsonb(e.regions)) = 'array'
  and jsonb_array_length(to_jsonb(e.regions)) > 0;

grant select on public.public_expert_profiles to anon, authenticated;

comment on view public.public_expert_profiles is
  'Lecture publique : jamais daily_rate, e-mail, téléphone, adresse, price_eur, ni agenda.';

commit;
