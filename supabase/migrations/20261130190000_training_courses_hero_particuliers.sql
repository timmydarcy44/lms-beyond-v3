alter table public.training_courses
  add column if not exists afficher_dans_hero_particuliers boolean,
  add column if not exists ordre_hero_particuliers integer,
  add column if not exists mise_en_avant boolean,
  add column if not exists cpf_eligible boolean,
  add column if not exists cpf_code text;

comment on column public.training_courses.afficher_dans_hero_particuliers is 'Inclure dans le carrousel hero de /particuliers';
comment on column public.training_courses.ordre_hero_particuliers is 'Ordre dans le carrousel hero Particuliers';
comment on column public.training_courses.mise_en_avant is 'Carte mise en avant sur /particuliers (max 4)';
comment on column public.training_courses.cpf_eligible is 'True uniquement si la formation est enregistrée RNCP ou Répertoire spécifique';
comment on column public.training_courses.cpf_code is 'Code RNCP ou RS (ex. RNCP39063) — obligatoire pour afficher Éligible CPF';

create table if not exists public.catalog_search_queries (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  format text,
  theme text,
  financement text,
  created_at timestamptz not null default now()
);

comment on table public.catalog_search_queries is 'Recherches catalogue particuliers — mots-clés sans donnée personnelle';

alter table public.catalog_search_queries enable row level security;
