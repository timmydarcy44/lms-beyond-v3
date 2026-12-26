-- Créneaux praticien : durée de séance, pause, séances enfants réservables.

alter table public.expert_slots
  add column if not exists session_duration_min integer not null default 50,
  add column if not exists buffer_min integer not null default 0,
  add column if not exists parent_slot_id uuid,
  add column if not exists booking_id uuid,
  add column if not exists weekly_until date,
  add column if not exists weekdays smallint[];

do $$
begin
  alter table public.expert_slots drop constraint if exists expert_slots_format_check;
exception
  when undefined_object then null;
end $$;

alter table public.expert_slots drop constraint if exists expert_slots_format_check;
alter table public.expert_slots
  add constraint expert_slots_format_check check (format in ('visio', 'presentiel', 'both'));

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'expert_slots_parent_fk'
  ) then
    alter table public.expert_slots
      add constraint expert_slots_parent_fk
      foreign key (parent_slot_id) references public.expert_slots(id) on delete cascade;
  end if;
end $$;

alter table public.expert_slots drop constraint if exists expert_slots_duration_check;
alter table public.expert_slots
  add constraint expert_slots_duration_check check (session_duration_min between 15 and 240);

alter table public.expert_slots drop constraint if exists expert_slots_buffer_check;
alter table public.expert_slots
  add constraint expert_slots_buffer_check check (buffer_min between 0 and 120);

create index if not exists expert_slots_parent_idx on public.expert_slots (parent_slot_id);
create index if not exists expert_slots_booking_idx on public.expert_slots (booking_id);
create index if not exists expert_slots_expert_starts_idx on public.expert_slots (expert_id, starts_at);
