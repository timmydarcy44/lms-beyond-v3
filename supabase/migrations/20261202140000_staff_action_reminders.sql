-- Relances staff (J-1 / J) pour les actions datées côté /super.
create table if not exists public.staff_action_reminders (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_id text not null,
  owner_email text not null,
  due_date date not null,
  wave text not null check (wave in ('eve', 'day')),
  sent_at timestamptz not null default now(),
  unique (source, source_id, wave, due_date)
);

create index if not exists staff_action_reminders_owner_due_idx
  on public.staff_action_reminders (owner_email, due_date);

alter table public.staff_action_reminders enable row level security;
