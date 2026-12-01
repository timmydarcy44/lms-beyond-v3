alter table public.training_courses
  add column if not exists thematique text,
  add column if not exists accroche_courte text,
  add column if not exists media_video_url text,
  add column if not exists media_poster_url text,
  add column if not exists ordre_hero integer,
  add column if not exists afficher_dans_hero_business boolean;

comment on column public.training_courses.thematique is 'ia | management | vente | diagnostic… — carrousel Business';
comment on column public.training_courses.accroche_courte is 'Accroche courte hero Business';
comment on column public.training_courses.media_video_url is 'Vidéo carte hero';
comment on column public.training_courses.media_poster_url is 'Poster carte hero';
comment on column public.training_courses.ordre_hero is 'Ordre dans le carrousel hero Business';
comment on column public.training_courses.afficher_dans_hero_business is 'Inclure dans le carrousel de /entreprises';
