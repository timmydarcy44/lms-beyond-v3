-- Droit studio Jessica : liste explicite par user_id.
-- Réversible : voir 20261215160000_jessica_studio_staff.down.sql
-- Être élève / patient / membre d’org ne confère aucun droit.

create table if not exists public.jessica_studio_staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.jessica_studio_staff enable row level security;

revoke all on table public.jessica_studio_staff from public, anon, authenticated;
grant select, insert, update, delete on table public.jessica_studio_staff to service_role;

-- Jessica Contentin (confirmé super_admins, droit studio séparé)
insert into public.jessica_studio_staff (user_id)
values ('fcdc770d-4474-43ae-97d6-e70ef7e58779')
on conflict (user_id) do update set is_active = true;
