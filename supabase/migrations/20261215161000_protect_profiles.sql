-- Protège role / rattachements org : l’utilisateur authentifié ne peut pas les changer.
-- Réversible : 20261215161000_protect_profiles.down.sql

create or replace function public.profiles_protect_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text;
begin
  jwt_role := coalesce(auth.role(), '');
  if jwt_role in ('service_role', 'postgres') then
    return NEW;
  end if;
  if auth.uid() is not null and exists (
    select 1 from public.super_admins sa where sa.user_id = auth.uid()
  ) then
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    NEW.role := 'learner';
    NEW.role_type := coalesce(NEW.role_type, 'learner');
    NEW.school_id := null;
    NEW.company_id := null;
    NEW.entreprise_id := null;
    NEW.access_care := coalesce(NEW.access_care, false);
    NEW.access_connect := coalesce(NEW.access_connect, false);
    NEW.access_lms := coalesce(NEW.access_lms, false);
    NEW.access_pro := coalesce(NEW.access_pro, false);
    NEW.is_pedagogical_manager := false;
    NEW.is_test := false;
    return NEW;
  end if;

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
  for each row
  execute function public.profiles_protect_privileged_columns();

create or replace function public.org_memberships_forbid_self_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('service_role', 'postgres') then
    return NEW;
  end if;
  if auth.uid() is not null and exists (
    select 1 from public.super_admins sa where sa.user_id = auth.uid()
  ) then
    return NEW;
  end if;
  if TG_OP = 'INSERT' and NEW.user_id is not distinct from auth.uid() then
    raise exception 'self_membership_forbidden';
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_org_memberships_no_self on public.org_memberships;
create trigger trg_org_memberships_no_self
  before insert on public.org_memberships
  for each row
  execute function public.org_memberships_forbid_self_insert();
