-- L’ancien test RPMS (échelles « niveau ») est retiré. Le nouveau gabarit est généré depuis Super → Cursus.
update public.school_curricula
set
  positionnement_title = null,
  positionnement_questions = null,
  updated_at = now()
where
  lower(coalesce(code, '')) like '%rpms%'
  or lower(coalesce(name, '')) like '%rpms%'
  or (
    lower(coalesce(name, '')) like '%pilotage%'
    and (
      lower(coalesce(name, '')) like '%médico%'
      or lower(coalesce(name, '')) like '%medico%'
    )
  );
