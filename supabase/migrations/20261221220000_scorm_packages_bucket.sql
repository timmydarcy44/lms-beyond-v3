-- Packages SCORM / xAPI importés (privé, lecture via API authentifiée).

do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit)
  values ('scorm-packages', 'scorm-packages', false, 52428800)
  on conflict (id) do update set file_size_limit = excluded.file_size_limit;
exception
  when undefined_table then null;
  when insufficient_privilege then null;
end $$;
