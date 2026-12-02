-- Espace entreprise : rattachement facture↔dossier, statuts devis/paiement, RLS lecture org.

alter table public.org_billing_documents
  add column if not exists payment_status text
    check (payment_status is null or payment_status in ('a_regler', 'payee', 'en_retard')),
  add column if not exists due_date date,
  add column if not exists training_course_id uuid references public.training_courses (id) on delete set null;

alter table public.formation_documents
  add column if not exists quote_status text
    check (quote_status is null or quote_status in ('a_signer', 'signe', 'refuse', 'expire'));

-- Échéance : copie de due_at existante, jamais une date inventée.
update public.org_billing_documents
set due_date = (due_at at time zone 'Europe/Paris')::date
where due_date is null and due_at is not null;

-- Statut de paiement dérivé des champs déjà présents (paid_at / status / due_at).
update public.org_billing_documents
set payment_status = 'payee'
where payment_status is null
  and (paid_at is not null or status = 'paid');

update public.org_billing_documents
set payment_status = 'en_retard'
where payment_status is null
  and paid_at is null
  and (
    status = 'overdue'
    or (status = 'issued' and due_at is not null and due_at < now())
  );

update public.org_billing_documents
set payment_status = 'a_regler'
where payment_status is null
  and paid_at is null
  and status = 'issued';

-- Devis : signé si signed_at / status, sinon à signer seulement s’il a été envoyé.
update public.formation_documents
set quote_status = 'signe'
where kind = 'devis'
  and quote_status is null
  and (signed_at is not null or status = 'signed');

update public.formation_documents
set quote_status = 'a_signer'
where kind = 'devis'
  and quote_status is null
  and sent_at is not null
  and signed_at is null
  and status is distinct from 'signed';

-- Rattachement sûr : UUID dossier déjà dans le stub, même organisation.
update public.org_billing_documents b
set formation_dossier_id = d.id
from public.formation_dossiers d
where b.formation_dossier_id is null
  and b.doc_type = 'invoice'
  and b.e_invoice_export_stub ? 'formation_dossier_id'
  and (b.e_invoice_export_stub->>'formation_dossier_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and d.id = (b.e_invoice_export_stub->>'formation_dossier_id')::uuid
  and d.organization_id = b.org_id;

-- Rattachement sûr : n° de devis unique dans l’organisation.
with quote_hits as (
  select
    b.id as billing_id,
    d.id as dossier_id,
    count(*) over (partition by b.id) as hit_count
  from public.org_billing_documents b
  join public.formation_documents fd
    on fd.kind = 'devis'
   and fd.quote_number is not null
   and b.e_invoice_export_stub->>'quote_number' is not null
   and fd.quote_number = b.e_invoice_export_stub->>'quote_number'
  join public.formation_dossiers d
    on d.id = fd.dossier_id
   and d.organization_id = b.org_id
  where b.formation_dossier_id is null
    and b.doc_type = 'invoice'
)
update public.org_billing_documents b
set formation_dossier_id = quote_hits.dossier_id
from quote_hits
where b.id = quote_hits.billing_id
  and quote_hits.hit_count = 1;

-- Rattachement sûr : training_course_id du stub, cours de la même org.
update public.org_billing_documents b
set training_course_id = c.id
from public.training_courses c
where b.training_course_id is null
  and b.doc_type = 'invoice'
  and b.e_invoice_export_stub ? 'training_course_id'
  and (b.e_invoice_export_stub->>'training_course_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and c.id = (b.e_invoice_export_stub->>'training_course_id')::uuid
  and c.organization_id = b.org_id;

-- Si un seul dossier de l’org porte ce cours, rattacher la facture.
with course_dossiers as (
  select
    b.id as billing_id,
    d.id as dossier_id,
    count(*) over (partition by b.id) as hit_count
  from public.org_billing_documents b
  join public.formation_dossiers d
    on d.organization_id = b.org_id
   and d.training_course_id is not null
   and d.training_course_id = b.training_course_id
  where b.formation_dossier_id is null
    and b.doc_type = 'invoice'
    and b.training_course_id is not null
)
update public.org_billing_documents b
set formation_dossier_id = course_dossiers.dossier_id
from course_dossiers
where b.id = course_dossiers.billing_id
  and course_dossiers.hit_count = 1;

create index if not exists org_billing_documents_course_idx
  on public.org_billing_documents (training_course_id)
  where training_course_id is not null;

-- Lecture RH : tout membre d’org (pas seulement admin) + profils company_id.
drop policy if exists org_billing_member_select on public.org_billing_documents;
create policy org_billing_member_select on public.org_billing_documents
  for select
  using (
    public.is_org_member(org_id)
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.company_id = org_billing_documents.org_id
    )
  );

drop policy if exists formation_documents_org_select on public.formation_documents;
create policy formation_documents_org_select on public.formation_documents
  for select
  using (
    exists (
      select 1
      from public.formation_dossiers d
      where d.id = formation_documents.dossier_id
        and (
          public.is_org_member(d.organization_id)
          or exists (
            select 1 from public.profiles p
            where p.id = auth.uid()
              and p.company_id = d.organization_id
          )
        )
    )
  );

comment on column public.org_billing_documents.payment_status is
  'a_regler | payee | en_retard — nullable si inconnu ; ne pas inventer.';
comment on column public.org_billing_documents.due_date is
  'Date d’échéance (jour), copiée de due_at si présent.';
comment on column public.formation_documents.quote_status is
  'a_signer | signe | refuse | expire — nullable ; refuse/expire seulement si renseignés.';
