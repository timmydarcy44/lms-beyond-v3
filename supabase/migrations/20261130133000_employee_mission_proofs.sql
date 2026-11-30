-- Preuves salarié sur objectifs / missions / formations.

alter table public.employee_missions
  add column if not exists proof_text text,
  add column if not exists proof_file_path text,
  add column if not exists proof_file_name text,
  add column if not exists proof_submitted_at timestamptz,
  add column if not exists difficulty_text text,
  add column if not exists difficulty_at timestamptz;
