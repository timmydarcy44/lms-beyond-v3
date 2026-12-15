-- Un utilisateur ne peut changer ni ses droits, ni ses rattachements.
begin;

-- Appels de confiance : service role, SQL Editor / connexion serveur directe, super-admin actif.
create or replace function public.is_trusted_writer()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.role(), '') = 'service_role'
    or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))
    or exists (
      select 1 from public.super_admins sa
      where sa.user_id = auth.uid() and sa.is_active is true
    );
$$;

create or replace function public.profiles_protect_privileged_columns()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_trusted_writer() then
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    NEW.role := 'learner';
    if NEW.role_type is null or NEW.role_type not in ('learner', 'particulier') then
      NEW.role_type := 'learner';
    end if;
    NEW.school_id := null;
    NEW.company_id := null;
    NEW.entreprise_id := null;
    NEW.access_care := false;
    NEW.access_connect := false;
    NEW.access_lms := false;
    NEW.access_pro := false;
    NEW.is_pedagogical_manager := false;
    NEW.is_test := false;
    return NEW;
  end if;

  NEW.id := OLD.id;
  NEW.role := OLD.role;
  NEW.role_type := OLD.role_type;
  NEW.school_id := OLD.school_id;
  NEW.company_id := OLD.company_id;
  NEW.entreprise_id := OLD.entreprise_id;
  NEW.access_care := OLD.access_care;
  NEW.access_connect := OLD.access_connect;
  NEW.access_lms := OLD.access_lms;
  NEW.access_pro := OLD.access_pro;
  NEW.is_pedagogical_manager := OLD.is_pedagogical_manager;
  NEW.is_test := OLD.is_test;
  return NEW;
end;
$$;

drop trigger if exists trg_profiles_protect_privileged on public.profiles;
create trigger trg_profiles_protect_privileged
  before insert or update on public.profiles
  for each row execute function public.profiles_protect_privileged_columns();

-- Rattachements : création et changement de rôle / d'organisation par le serveur uniquement.
create or replace function public.org_memberships_forbid_self_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_trusted_writer() then
    return NEW;
  end if;
  if TG_OP = 'INSERT' then
    raise exception 'membership_server_only';
  end if;
  if NEW.user_id is distinct from OLD.user_id
     or NEW.org_id is distinct from OLD.org_id
     or NEW.role is distinct from OLD.role then
    raise exception 'membership_server_only';
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_org_memberships_no_self on public.org_memberships;
create trigger trg_org_memberships_no_self
  before insert or update on public.org_memberships
  for each row execute function public.org_memberships_forbid_self_insert();

commit;
