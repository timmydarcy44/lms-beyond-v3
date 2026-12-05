-- Sauvegardes d'offres publiques (étoile) + correction faute « Junionr ».
-- Ne supprime aucun doublon.

begin;

create table if not exists public.learner_saved_public_offers (
  user_id uuid not null references auth.users (id) on delete cascade,
  offer_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, offer_slug)
);

create index if not exists learner_saved_public_offers_user_idx
  on public.learner_saved_public_offers (user_id, created_at desc);

comment on table public.learner_saved_public_offers is
  'Offres publiques sauvegardées par l''apprenant (étoile, persistée).';

alter table public.learner_saved_public_offers enable row level security;

drop policy if exists learner_saved_public_offers_own on public.learner_saved_public_offers;
create policy learner_saved_public_offers_own
  on public.learner_saved_public_offers
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, delete, update on public.learner_saved_public_offers to authenticated;

update public.job_offers
set title = replace(title, 'Junionr', 'Junior')
where title like '%Junionr%';

commit;
