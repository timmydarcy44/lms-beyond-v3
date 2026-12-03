-- NDA officiel Byound Business sur les documents administratifs.
update public.of_settings
set nda = '28140502614'
where nda is null
   or btrim(nda) = ''
   or replace(nda, ' ', '') in ('28280164028', '28140502614');
