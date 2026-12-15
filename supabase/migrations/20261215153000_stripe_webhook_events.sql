create table if not exists public.stripe_webhook_events (
  id text primary key,
  source text not null default 'nevo',
  created_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;
