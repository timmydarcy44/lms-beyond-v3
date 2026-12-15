drop trigger if exists trg_profiles_protect_privileged on public.profiles;
drop function if exists public.profiles_protect_privileged_columns();
drop trigger if exists trg_org_memberships_no_self on public.org_memberships;
drop function if exists public.org_memberships_forbid_self_insert();
