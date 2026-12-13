-- Accès SaaS (RH / LMS / Recruitment). Défaut true pour ne pas verrouiller
-- les organisations existantes ni les comptes créés depuis Super / CRM.
-- Les inscriptions dashboard/entreprise posent saas_access = false.
alter table public.organizations
  add column if not exists saas_access boolean not null default true;

comment on column public.organizations.saas_access is
  'true = modules RH / LMS / Recruitment ouverts. false = inscription self-serve en attente d’abonnement.';

create or replace function public.complete_entreprise_signup(
  p_request_id uuid,
  p_user_id uuid,
  p_email text,
  p_first_name text,
  p_last_name text,
  p_company text,
  p_slug text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_mode text;
  v_verified timestamptz;
  v_full text;
begin
  select mode, verified_at into v_mode, v_verified
  from public.signup_requests
  where id = p_request_id
  for update;

  if v_verified is not null then
    select company_id into v_org from public.profiles where id = p_user_id;
    return v_org;
  end if;

  select company_id into v_org from public.profiles where id = p_user_id;
  if v_mode = 'login' or v_org is not null then
    update public.signup_requests set verified_at = now() where id = p_request_id;
    return v_org;
  end if;

  v_full := trim(both from concat_ws(' ', nullif(trim(p_first_name), ''), nullif(trim(p_last_name), '')));

  insert into public.organizations (name, slug, onboarding_step, saas_access)
  values (coalesce(nullif(trim(p_company), ''), 'Mon entreprise'), p_slug, 'account_activated', false)
  returning id into v_org;

  insert into public.profiles (id, email, first_name, last_name, full_name, role, role_type, company_id)
  values (p_user_id, lower(trim(p_email)), trim(p_first_name), trim(p_last_name), v_full, 'entreprise', 'entreprise', v_org)
  on conflict (id) do update set
    email = excluded.email,
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    full_name = excluded.full_name,
    role = 'entreprise',
    role_type = 'entreprise',
    company_id = coalesce(public.profiles.company_id, excluded.company_id);

  insert into public.org_memberships (org_id, user_id, role)
  select v_org, p_user_id, 'admin'
  where not exists (
    select 1 from public.org_memberships
    where org_id = v_org and user_id = p_user_id
  );

  update public.organizations set edge_profile_completed = false where id = v_org;
  update public.signup_requests set verified_at = now() where id = p_request_id;
  return v_org;
end;
$$;
