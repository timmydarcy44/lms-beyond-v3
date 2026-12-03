-- Dédoublonne les charges fixes (seed concurrent) puis empêche la récidive.

delete from public.bp_charges a
using public.bp_charges b
where a.exercice_id = b.exercice_id
  and lower(a.label) = lower(b.label)
  and a.periodicity = b.periodicity
  and coalesce(a.month, '0001-01-01'::date) = coalesce(b.month, '0001-01-01'::date)
  and a.id > b.id;

create unique index if not exists bp_charges_poste_uidx
  on public.bp_charges (
    exercice_id,
    lower(label),
    periodicity,
    coalesce(month, '0001-01-01'::date)
  );
