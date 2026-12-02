-- Flux iCal (import lecture seule + export abonnement). Pas d’OAuth.

create table if not exists public.agenda_external_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  label text not null,
  ics_url_encrypted text not null,
  ics_host text not null,
  import_mode text not null default 'busy_only' check (import_mode in ('busy_only', 'full')),
  enabled boolean not null default true,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create index if not exists agenda_external_feeds_user_idx on public.agenda_external_feeds (user_id);

create table if not exists public.agenda_external_events (
  id uuid primary key default gen_random_uuid(),
  feed_id uuid not null references public.agenda_external_feeds (id) on delete cascade,
  external_uid text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  title text,
  location text,
  constraint agenda_external_events_time_order check (ends_at > starts_at)
);

create unique index if not exists agenda_external_events_uid_idx
  on public.agenda_external_events (feed_id, external_uid, starts_at);
create index if not exists agenda_external_events_range_idx
  on public.agenda_external_events (starts_at, ends_at);

create table if not exists public.agenda_feed_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists agenda_feed_tokens_user_idx on public.agenda_feed_tokens (user_id);

alter table public.agenda_external_feeds enable row level security;
alter table public.agenda_external_events enable row level security;
alter table public.agenda_feed_tokens enable row level security;

drop policy if exists agenda_external_feeds_own on public.agenda_external_feeds;
create policy agenda_external_feeds_own on public.agenda_external_feeds
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists agenda_feed_tokens_own on public.agenda_feed_tokens;
create policy agenda_feed_tokens_own on public.agenda_feed_tokens
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists agenda_external_events_super_select on public.agenda_external_events;
create policy agenda_external_events_super_select on public.agenda_external_events
  for select
  using (public.is_active_super_admin(auth.uid()));

drop policy if exists agenda_external_events_owner_write on public.agenda_external_events;
create policy agenda_external_events_owner_write on public.agenda_external_events
  for all
  using (
    exists (
      select 1 from public.agenda_external_feeds f
      where f.id = feed_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.agenda_external_feeds f
      where f.id = feed_id and f.user_id = auth.uid()
    )
  );

revoke all on public.agenda_external_feeds from anon, public;
revoke all on public.agenda_external_events from anon, public;
revoke all on public.agenda_feed_tokens from anon, public;
grant select, insert, update, delete on public.agenda_external_feeds to authenticated;
grant select, insert, update, delete on public.agenda_external_events to authenticated;
grant select, insert, update, delete on public.agenda_feed_tokens to authenticated;
