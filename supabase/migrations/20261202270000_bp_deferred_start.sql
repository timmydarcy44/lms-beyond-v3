-- Pas de CA sept.–déc. 2027. School : aucun contrat avant la rentrée septembre 2028.

update public.bp_objectifs_mensuels o
set value = 0
from public.bp_exercices e
where o.exercice_id = e.id
  and e.starts_on = '2027-09-01'
  and o.month in ('2027-09-01', '2027-10-01', '2027-11-01', '2027-12-01')
  and o.indicator in ('formations', 'contrats_demarres', 'clients_actifs', 'parcours_praticiens', 'praticiens_abonnes');

update public.bp_objectifs_mensuels o
set value = 0
from public.bp_exercices e
where o.exercice_id = e.id
  and e.starts_on = '2027-09-01'
  and o.activity = 'school'
  and o.indicator = 'contrats_demarres';

update public.bp_objectifs_mensuels o
set value = 0
from public.bp_exercices e
where o.exercice_id = e.id
  and e.starts_on = '2027-09-01'
  and o.activity = 'school'
  and o.indicator = 'admissions'
  and o.month >= '2027-01-01'
  and o.month < '2028-01-01';
