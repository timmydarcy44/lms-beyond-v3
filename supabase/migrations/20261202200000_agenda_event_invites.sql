-- Invitations rendez-vous (lien public d’acceptation). Token stocké en hash uniquement.

create table if not exists public.agenda_event_invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.agenda_events (id) on delete cascade,
  token_hash text not null unique,
  guest_email text not null,
  guest_name text,
  guest_role text,
  organization_id uuid references public.organizations (id) on delete set null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  responded_at timestamptz,
  created_by uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists agenda_event_invites_event_idx on public.agenda_event_invites (event_id);
create index if not exists agenda_event_invites_email_idx on public.agenda_event_invites (guest_email);

alter table public.agenda_event_invites enable row level security;

drop policy if exists agenda_event_invites_super on public.agenda_event_invites;
create policy agenda_event_invites_super on public.agenda_event_invites
  for all
  using (public.is_active_super_admin(auth.uid()))
  with check (public.is_active_super_admin(auth.uid()));

revoke all on public.agenda_event_invites from anon, public;
grant select, insert, update, delete on public.agenda_event_invites to authenticated;
