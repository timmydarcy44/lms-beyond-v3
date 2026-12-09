-- Valider un expert publie sa page : rattrape les comptes déjà approved.

begin;

update public.experts
set verified_at = coalesce(verified_at, now())
where review_status = 'approved'
  and coalesce(is_active, true) = true
  and verified_at is null;

commit;
