-- Agenda partagé Super (Jérôme, Jessica, Timmy). Lecture/écriture super_admin uniquement.
-- Care privé : la vue agenda_events_visible masque titre, notes, contact et lieu.

alter table public.profiles
  add column if not exists agenda_color text;

update public.profiles
set agenda_color = '#FF9B54'
where agenda_color is null
  and lower(coalesce(email, '')) in ('jerome.picot@byound.fr', 'jerome.picot@edgebs.fr');

update public.profiles
set agenda_color = '#3FD0B8'
where agenda_color is null
  and lower(coalesce(email, '')) in ('jessica.contentin@byound.fr', 'contentin.cabinet@gmail.com');

update public.profiles
set agenda_color = '#8B7BFF'
where agenda_color is null
  and lower(coalesce(email, '')) = 'timmydarcy44@gmail.com';

create table if not exists public.agenda_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in (
    'rdv_client', 'rdv_prospect', 'visio', 'formation', 'interne', 'evenement', 'care_prive'
  )),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location_type text check (location_type is null or location_type in ('sur_place', 'visio', 'telephone')),
  location_label text,
  visio_url text,
  organization_id uuid references public.organizations (id) on delete set null,
  contact_name text,
  contact_role text,
  objective text,
  notes text,
  report text,
  external_id text,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agenda_events_time_order check (ends_at > starts_at)
);

create index if not exists agenda_events_starts_idx on public.agenda_events (starts_at);
create index if not exists agenda_events_created_by_idx on public.agenda_events (created_by);
create index if not exists agenda_events_type_idx on public.agenda_events (type);
create index if not exists agenda_events_external_id_idx on public.agenda_events (external_id);

create table if not exists public.agenda_event_participants (
  event_id uuid not null references public.agenda_events (id) on delete cascade,
  user_id uuid not null,
  primary key (event_id, user_id)
);

create index if not exists agenda_event_participants_user_idx on public.agenda_event_participants (user_id);

create table if not exists public.agenda_actions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  with_label text,
  organization_id uuid references public.organizations (id) on delete set null,
  channel_label text,
  due_date date,
  status text not null default 'a_faire' check (status in ('a_faire', 'fait')),
  source_event_id uuid references public.agenda_events (id) on delete set null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create index if not exists agenda_actions_due_idx on public.agenda_actions (due_date, status);
create index if not exists agenda_actions_source_idx on public.agenda_actions (source_event_id);

create table if not exists public.agenda_action_assignees (
  action_id uuid not null references public.agenda_actions (id) on delete cascade,
  user_id uuid not null,
  primary key (action_id, user_id)
);

create index if not exists agenda_action_assignees_user_idx on public.agenda_action_assignees (user_id);

create or replace function public.agenda_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists agenda_events_updated_at on public.agenda_events;
create trigger agenda_events_updated_at
  before update on public.agenda_events
  for each row execute function public.agenda_touch_updated_at();

create or replace function public.is_active_super_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.super_admins sa
    where sa.user_id = p_user_id
      and sa.is_active = true
  );
$$;

alter table public.agenda_events enable row level security;
alter table public.agenda_event_participants enable row level security;
alter table public.agenda_actions enable row level security;
alter table public.agenda_action_assignees enable row level security;

drop policy if exists agenda_events_super_admin on public.agenda_events;
create policy agenda_events_super_admin on public.agenda_events
  for all
  using (public.is_active_super_admin(auth.uid()))
  with check (public.is_active_super_admin(auth.uid()));

drop policy if exists agenda_event_participants_super_admin on public.agenda_event_participants;
create policy agenda_event_participants_super_admin on public.agenda_event_participants
  for all
  using (public.is_active_super_admin(auth.uid()))
  with check (public.is_active_super_admin(auth.uid()));

drop policy if exists agenda_actions_super_admin on public.agenda_actions;
create policy agenda_actions_super_admin on public.agenda_actions
  for all
  using (public.is_active_super_admin(auth.uid()))
  with check (public.is_active_super_admin(auth.uid()));

drop policy if exists agenda_action_assignees_super_admin on public.agenda_action_assignees;
create policy agenda_action_assignees_super_admin on public.agenda_action_assignees
  for all
  using (public.is_active_super_admin(auth.uid()))
  with check (public.is_active_super_admin(auth.uid()));

revoke all on public.agenda_events from anon, public;
revoke all on public.agenda_event_participants from anon, public;
revoke all on public.agenda_actions from anon, public;
revoke all on public.agenda_action_assignees from anon, public;
grant select, insert, update, delete on public.agenda_events to authenticated;
grant select, insert, update, delete on public.agenda_event_participants to authenticated;
grant select, insert, update, delete on public.agenda_actions to authenticated;
grant select, insert, update, delete on public.agenda_action_assignees to authenticated;

create or replace view public.agenda_events_visible
with (security_invoker = true) as
select
  e.id,
  case
    when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then 'Créneau privé'
    else e.title
  end as title,
  e.type,
  e.starts_at,
  e.ends_at,
  e.all_day,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.location_type end as location_type,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.location_label end as location_label,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.visio_url end as visio_url,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.organization_id end as organization_id,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.contact_name end as contact_name,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.contact_role end as contact_role,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.objective end as objective,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.notes end as notes,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.report end as report,
  case when e.type = 'care_prive' and e.created_by is distinct from auth.uid() then null else e.external_id end as external_id,
  e.created_by,
  e.created_at,
  e.updated_at,
  (e.type = 'care_prive' and e.created_by is distinct from auth.uid()) as is_private_masked
from public.agenda_events e;

grant select on public.agenda_events_visible to authenticated;
grant execute on function public.is_active_super_admin(uuid) to authenticated;
