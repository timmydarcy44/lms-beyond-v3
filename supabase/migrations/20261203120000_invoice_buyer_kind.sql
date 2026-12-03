alter table public.org_billing_documents
  add column if not exists buyer_kind text,
  add column if not exists installment_kind text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'org_billing_documents_buyer_kind_check'
  ) then
    alter table public.org_billing_documents
      add constraint org_billing_documents_buyer_kind_check
      check (buyer_kind is null or buyer_kind in ('particulier', 'professionnel'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'org_billing_documents_installment_kind_check'
  ) then
    alter table public.org_billing_documents
      add constraint org_billing_documents_installment_kind_check
      check (installment_kind is null or installment_kind in ('full', 'deposit', 'balance'));
  end if;
end $$;

comment on column public.org_billing_documents.buyer_kind is
  'particulier = acompte 30 % à la création, solde plus tard ; professionnel = 100 %.';
comment on column public.org_billing_documents.installment_kind is
  'full | deposit (30 %) | balance. Le CA réalisé = amount_ht_cents à issued_at.';
