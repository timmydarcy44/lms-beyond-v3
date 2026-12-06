-- Pulse : baromètre anonyme. Aucun user_id dans pulse_responses.
begin;

create table if not exists public.pulse_settings (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  enabled boolean not null default false,
  activated_at timestamptz,
  activated_by uuid,
  cse_confirmed boolean not null default false,
  cse_confirmed_by uuid,
  cse_confirmed_at timestamptz
);

create table if not exists public.pulse_participation (
  user_id uuid not null references auth.users (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  week date not null,
  primary key (user_id, week)
);

create index if not exists pulse_participation_org_week_idx
  on public.pulse_participation (org_id, week);

create table if not exists public.pulse_inbox (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  team_id uuid,
  week date not null,
  q_mood smallint not null check (q_mood between 1 and 5),
  q_energy smallint not null check (q_energy between 1 and 5),
  q_workload smallint not null check (q_workload between 1 and 5),
  q_support smallint not null check (q_support between 1 and 5),
  q_recognition smallint not null check (q_recognition between 1 and 5),
  q_rotating_key text,
  q_rotating_value smallint check (q_rotating_value is null or q_rotating_value between 1 and 5)
);

create table if not exists public.pulse_responses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  team_id uuid,
  week date not null,
  q_mood smallint not null check (q_mood between 1 and 5),
  q_energy smallint not null check (q_energy between 1 and 5),
  q_workload smallint not null check (q_workload between 1 and 5),
  q_support smallint not null check (q_support between 1 and 5),
  q_recognition smallint not null check (q_recognition between 1 and 5),
  q_rotating_key text,
  q_rotating_value smallint check (q_rotating_value is null or q_rotating_value between 1 and 5)
);

create index if not exists pulse_responses_org_week_idx on public.pulse_responses (org_id, week);

create table if not exists public.pulse_teams (
  team_id uuid primary key,
  org_id uuid not null references public.organizations (id) on delete cascade,
  label text not null
);

create table if not exists public.pulse_private_history (
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null,
  ciphertext text not null,
  primary key (user_id, week)
);

create table if not exists public.pulse_reminder_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reminders_enabled boolean not null default true
);

create table if not exists public.pulse_card_seen (
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null,
  primary key (user_id, week)
);

create table if not exists public.pulse_email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  org_id uuid not null,
  user_id uuid not null,
  week date not null,
  sent_at timestamptz not null default now(),
  unique (kind, org_id, user_id, week)
);

create table if not exists public.pulse_mail_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null,
  used_at timestamptz,
  expires_at timestamptz not null
);

alter table public.pulse_settings enable row level security;
alter table public.pulse_participation enable row level security;
alter table public.pulse_inbox enable row level security;
alter table public.pulse_responses enable row level security;
alter table public.pulse_teams enable row level security;
alter table public.pulse_private_history enable row level security;
alter table public.pulse_reminder_prefs enable row level security;
alter table public.pulse_card_seen enable row level security;
alter table public.pulse_email_log enable row level security;
alter table public.pulse_mail_tokens enable row level security;

-- Aucune policy sur pulse_responses ni pulse_inbox : lecture impossible via le rôle authenticated.
-- Historique privé : uniquement le salarié.

drop policy if exists pulse_private_history_own on public.pulse_private_history;
create policy pulse_private_history_own
  on public.pulse_private_history
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists pulse_participation_own on public.pulse_participation;
create policy pulse_participation_own
  on public.pulse_participation
  for select
  using (auth.uid() = user_id);

drop policy if exists pulse_reminders_own on public.pulse_reminder_prefs;
create policy pulse_reminders_own
  on public.pulse_reminder_prefs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists pulse_card_seen_own on public.pulse_card_seen;
create policy pulse_card_seen_own
  on public.pulse_card_seen
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists pulse_settings_select_member on public.pulse_settings;
create policy pulse_settings_select_member
  on public.pulse_settings
  for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.company_id = pulse_settings.org_id
    )
  );

grant select, insert, delete, update on public.pulse_private_history to authenticated;
grant select on public.pulse_participation to authenticated;
grant select, insert, update, delete on public.pulse_reminder_prefs to authenticated;
grant select, insert, delete on public.pulse_card_seen to authenticated;
grant select on public.pulse_settings to authenticated;

revoke all on public.pulse_responses from authenticated, anon;
revoke all on public.pulse_inbox from authenticated, anon;
revoke all on public.pulse_email_log from authenticated, anon;
revoke all on public.pulse_mail_tokens from authenticated, anon;

create or replace function public.pulse_paris_monday(ts timestamptz default now())
returns date
language sql
stable
as $$
  select (date_trunc('week', timezone('Europe/Paris', ts)))::date;
$$;

create or replace function public.pulse_window_open(ts timestamptz default now())
returns boolean
language sql
stable
as $$
  select extract(isodow from timezone('Europe/Paris', ts)) between 1 and 5;
$$;

create or replace function public.submit_pulse(
  p_org_id uuid,
  p_team_id uuid,
  p_team_label text,
  p_week date,
  p_mood smallint,
  p_energy smallint,
  p_workload smallint,
  p_support smallint,
  p_recognition smallint,
  p_rotating_key text default null,
  p_rotating_value smallint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  settings public.pulse_settings%rowtype;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if not public.pulse_window_open(now()) then
    raise exception 'window_closed';
  end if;
  if p_week is distinct from public.pulse_paris_monday(now()) then
    raise exception 'wrong_week';
  end if;
  if p_mood not between 1 and 5 or p_energy not between 1 and 5 or p_workload not between 1 and 5
     or p_support not between 1 and 5 or p_recognition not between 1 and 5 then
    raise exception 'invalid_score';
  end if;

  select * into settings from public.pulse_settings where org_id = p_org_id;
  if settings.org_id is null or settings.enabled is not true or settings.cse_confirmed is not true then
    raise exception 'pulse_inactive';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = uid and p.company_id = p_org_id
  ) then
    raise exception 'wrong_org';
  end if;

  insert into public.pulse_participation (user_id, org_id, week)
  values (uid, p_org_id, p_week);
  -- unique violation → already answered

  if p_team_id is not null and coalesce(p_team_label, '') <> '' then
    insert into public.pulse_teams (team_id, org_id, label)
    values (p_team_id, p_org_id, p_team_label)
    on conflict (team_id) do update set label = excluded.label;
  end if;

  insert into public.pulse_inbox (
    org_id, team_id, week, q_mood, q_energy, q_workload, q_support, q_recognition, q_rotating_key, q_rotating_value
  ) values (
    p_org_id, p_team_id, p_week, p_mood, p_energy, p_workload, p_support, p_recognition, p_rotating_key, p_rotating_value
  );

  return jsonb_build_object('ok', true);
exception
  when unique_violation then
    raise exception 'already_answered';
end;
$$;

revoke all on function public.submit_pulse(uuid, uuid, text, date, smallint, smallint, smallint, smallint, smallint, text, smallint) from public;
grant execute on function public.submit_pulse(uuid, uuid, text, date, smallint, smallint, smallint, smallint, smallint, text, smallint) to authenticated;

create or replace function public.flush_pulse_inbox(p_limit int default 200)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  moved int := 0;
  r record;
begin
  for r in
    select * from public.pulse_inbox order by random() limit greatest(1, least(p_limit, 500))
  loop
    insert into public.pulse_responses (
      id, org_id, team_id, week, q_mood, q_energy, q_workload, q_support, q_recognition, q_rotating_key, q_rotating_value
    ) values (
      gen_random_uuid(), r.org_id, r.team_id, r.week, r.q_mood, r.q_energy, r.q_workload, r.q_support, r.q_recognition, r.q_rotating_key, r.q_rotating_value
    );
    delete from public.pulse_inbox where id = r.id;
    moved := moved + 1;
  end loop;
  return moved;
end;
$$;

revoke all on function public.flush_pulse_inbox(int) from public, authenticated, anon;
grant execute on function public.flush_pulse_inbox(int) to service_role;

create or replace function public.get_pulse_aggregates(p_org_id uuid, p_week date, p_weeks int default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  k int := 5;
  rec record;
  global_n int := 0;
  participants int := 0;
  headcount int := 0;
  teams jsonb := '[]'::jsonb;
  weeks jsonb := '[]'::jsonb;
  mood_sum numeric := 0;
  energy_sum numeric := 0;
  workload_sum numeric := 0;
  support_sum numeric := 0;
  recognition_sum numeric := 0;
  team_rows jsonb := '[]'::jsonb;
  hidden int;
  vis int;
  smallest_key text;
begin
  select count(*) into participants
  from public.pulse_participation
  where org_id = p_org_id and week = p_week;

  select count(*) into headcount
  from public.employees
  where company_id = p_org_id;

  select count(*), coalesce(sum(q_mood),0), coalesce(sum(q_energy),0), coalesce(sum(q_workload),0),
         coalesce(sum(q_support),0), coalesce(sum(q_recognition),0)
    into global_n, mood_sum, energy_sum, workload_sum, support_sum, recognition_sum
  from public.pulse_responses
  where org_id = p_org_id and week = p_week;

  select coalesce(jsonb_agg(jsonb_build_object(
      'key', coalesce(team_id::text, 'none'),
      'label', coalesce((select label from public.pulse_teams t where t.team_id = pulse_responses.team_id), 'Sans équipe'),
      'n', cnt,
      'mood_sum', mood_s,
      'energy_sum', energy_s,
      'workload_sum', workload_s,
      'support_sum', support_s,
      'recognition_sum', recognition_s
    )), '[]'::jsonb)
    into team_rows
  from (
    select team_id,
           count(*)::int as cnt,
           sum(q_mood) as mood_s,
           sum(q_energy) as energy_s,
           sum(q_workload) as workload_s,
           sum(q_support) as support_s,
           sum(q_recognition) as recognition_s
    from public.pulse_responses
    where org_id = p_org_id and week = p_week
    group by team_id
  ) s;

  -- k-anonymity + subtraction
  team_rows := (
    select coalesce(jsonb_agg(elem || jsonb_build_object('suppressed', (elem->>'n')::int < k)), '[]'::jsonb)
    from jsonb_array_elements(team_rows) elem
  );

  loop
    select count(*) filter (where (e->>'suppressed')::boolean),
           count(*) filter (where not (e->>'suppressed')::boolean)
      into hidden, vis
    from jsonb_array_elements(team_rows) e;
    exit when hidden <> 1 or vis < 1;
    select e->>'key' into smallest_key
    from jsonb_array_elements(team_rows) e
    where not (e->>'suppressed')::boolean
    order by (e->>'n')::int, e->>'key'
    limit 1;
    team_rows := (
      select jsonb_agg(
        case when e->>'key' = smallest_key then e || '{"suppressed": true}'::jsonb else e end
      )
      from jsonb_array_elements(team_rows) e
    );
  end loop;

  teams := (
    select coalesce(jsonb_agg(
      case when (e->>'suppressed')::boolean then
        jsonb_build_object('key', e->>'key', 'label', e->>'label', 'n', (e->>'n')::int, 'suppressed', true)
      else
        jsonb_build_object(
          'key', e->>'key',
          'label', e->>'label',
          'n', (e->>'n')::int,
          'suppressed', false,
          'means', jsonb_build_object(
            'mood', round((e->>'mood_sum')::numeric / (e->>'n')::numeric, 1),
            'energy', round((e->>'energy_sum')::numeric / (e->>'n')::numeric, 1),
            'workload', round((e->>'workload_sum')::numeric / (e->>'n')::numeric, 1),
            'support', round((e->>'support_sum')::numeric / (e->>'n')::numeric, 1),
            'recognition', round((e->>'recognition_sum')::numeric / (e->>'n')::numeric, 1)
          )
        )
      end
    ), '[]'::jsonb)
    from jsonb_array_elements(team_rows) e
  );

  weeks := (
    select coalesce(jsonb_agg(w order by (w->>'week') desc), '[]'::jsonb)
    from (
      select jsonb_build_object(
        'week', week,
        'n', cnt,
        'suppressed', cnt < k,
        'means', case when cnt < k then null else jsonb_build_object(
          'mood', round(mood_s / cnt, 1),
          'energy', round(energy_s / cnt, 1),
          'workload', round(workload_s / cnt, 1),
          'support', round(support_s / cnt, 1),
          'recognition', round(recognition_s / cnt, 1)
        ) end
      ) w
      from (
        select week,
               count(*)::numeric as cnt,
               sum(q_mood)::numeric as mood_s,
               sum(q_energy)::numeric as energy_s,
               sum(q_workload)::numeric as workload_s,
               sum(q_support)::numeric as support_s,
               sum(q_recognition)::numeric as recognition_s
        from public.pulse_responses
        where org_id = p_org_id
          and week <= p_week
          and week > p_week - (greatest(p_weeks, 1) || ' weeks')::interval
        group by week
      ) x
    ) z
  );

  return jsonb_build_object(
    'week', p_week,
    'participants', participants,
    'headcount', headcount,
    'global', case when global_n < k then jsonb_build_object('n', global_n, 'suppressed', true)
      else jsonb_build_object(
        'n', global_n,
        'suppressed', false,
        'means', jsonb_build_object(
          'mood', round(mood_sum / global_n, 1),
          'energy', round(energy_sum / global_n, 1),
          'workload', round(workload_sum / global_n, 1),
          'support', round(support_sum / global_n, 1),
          'recognition', round(recognition_sum / global_n, 1)
        )
      ) end,
    'teams', teams,
    'weeks', weeks
  );
end;
$$;

revoke all on function public.get_pulse_aggregates(uuid, date, int) from public, anon, authenticated;
grant execute on function public.get_pulse_aggregates(uuid, date, int) to service_role;

comment on table public.pulse_responses is 'Réponses anonymes. Jamais de user_id. Lecture uniquement via get_pulse_aggregates.';
comment on table public.pulse_participation is 'Qui a répondu, sans les scores.';
comment on table public.pulse_private_history is 'Historique chiffré du salarié. RLS = auth.uid() uniquement.';

commit;
