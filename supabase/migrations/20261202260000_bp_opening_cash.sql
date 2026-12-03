-- Trésorerie de départ réelle (7 000 €), distincte du résultat du premier mois.

insert into public.bp_hypotheses (exercice_id, key, label, value, unit, comment)
select
  e.id,
  'tresorerie_ouverture',
  'Trésorerie de départ',
  7000,
  'eur',
  'Cash réel à date (décembre 2026), pas le résultat du premier mois'
from public.bp_exercices e
where not exists (
  select 1 from public.bp_hypotheses h
  where h.exercice_id = e.id and h.key = 'tresorerie_ouverture'
);
