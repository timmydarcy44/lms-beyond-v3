-- Consentements publics page École : logos entreprises, portraits, droit à l’image.

alter table public.cfa_companies
  add column if not exists logo_autorise boolean not null default false;

comment on column public.cfa_companies.logo_autorise is
  'Accord écrit pour afficher le logo sur byound.fr. Jamais true par défaut.';

alter table public.companies
  add column if not exists logo_autorise boolean not null default false;

comment on column public.companies.logo_autorise is
  'Accord écrit pour afficher le logo sur les pages publiques.';

-- Table experts : ajouter afficher_sur_site en prod si la table existe déjà.
-- (pas d’ALTER ici : le nom/schéma experts n’est pas créé dans ce dépôt.)
