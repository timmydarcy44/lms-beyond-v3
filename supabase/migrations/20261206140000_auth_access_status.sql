-- Lecture batch de last_sign_in_at sans N× auth.admin.getUserById (timeouts Vercel).
create or replace function public.auth_access_status(p_ids uuid[])
returns table (
  id uuid,
  last_sign_in_at timestamptz,
  password_set boolean,
  auth_found boolean
)
language sql
stable
security definer
set search_path = auth, public
as $$
  select
    u.id,
    u.last_sign_in_at,
    (
      coalesce(u.encrypted_password, '') <> ''
      and coalesce(u.raw_user_meta_data->>'needs_password_setup', 'false') is distinct from 'true'
    ) as password_set,
    true as auth_found
  from auth.users u
  where u.id = any (p_ids);
$$;

revoke all on function public.auth_access_status(uuid[]) from public;
revoke all on function public.auth_access_status(uuid[]) from anon;
revoke all on function public.auth_access_status(uuid[]) from authenticated;
grant execute on function public.auth_access_status(uuid[]) to service_role;
