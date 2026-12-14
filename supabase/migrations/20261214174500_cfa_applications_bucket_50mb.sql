-- Scans CNI / CV PDF lourds (plafond projet Storage : 50 Mo).
update storage.buckets
set file_size_limit = 52428800
where id = 'cfa-applications';
