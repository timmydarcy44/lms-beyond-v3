-- Fiche patient cabinet : identité enrichie (export Doctolib / logiciel métier).

alter table public.expert_care_clients
  add column if not exists external_ref text,
  add column if not exists gender text,
  add column if not exists birth_date date,
  add column if not exists email_2 text,
  add column if not exists phone_2 text,
  add column if not exists country text,
  add column if not exists provenance text,
  add column if not exists communication text,
  add column if not exists last_reason text,
  add column if not exists last_place text,
  add column if not exists appointments_done integer not null default 0,
  add column if not exists appointments_upcoming integer not null default 0,
  add column if not exists cancellations_pro integer not null default 0,
  add column if not exists cancellations_patient integer not null default 0,
  add column if not exists last_appointment_at timestamptz,
  add column if not exists next_appointment_at timestamptz,
  add column if not exists waitlisted boolean not null default false,
  add column if not exists care_started_at date,
  add column if not exists blacklisted_at timestamptz,
  add column if not exists no_show_count integer not null default 0,
  add column if not exists cabinet_profile jsonb not null default '{}'::jsonb;

create unique index if not exists expert_care_clients_external_ref_uidx
  on public.expert_care_clients (expert_id, external_ref)
  where external_ref is not null and external_ref <> '';

do $$
begin
  alter table public.expert_care_clients drop constraint if exists expert_care_clients_kind_check;
  alter table public.expert_care_clients
    add constraint expert_care_clients_kind_check
    check (client_kind in ('parent', 'adulte', 'entreprise', 'enfant'));
exception
  when others then null;
end $$;
