alter table public.agenda_events
  add column if not exists organization_name text;

alter table public.agenda_events
  add column if not exists pipeline_deal_id uuid references public.crm_pipeline_deals (id) on delete set null;

create index if not exists agenda_events_pipeline_deal_idx
  on public.agenda_events (pipeline_deal_id)
  where pipeline_deal_id is not null;
