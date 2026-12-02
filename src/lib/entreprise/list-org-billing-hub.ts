import type { SupabaseClient } from "@supabase/supabase-js";
import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import { parisDateKey } from "@/lib/care/working-days";
import { isVisibleClientDocument } from "@/lib/entreprise/contract-documents";
import {
  centsOrNull,
  derivePaymentStatus,
  deriveQuoteStatus,
  formatHt,
  globalChip,
  groupKeyFor,
  latestByIssued,
  remainingToPayCents,
  shortDocDate,
  sumKnownHt,
  tileState,
  urgencyForGroup,
  type OrgBillingDoc,
  type TrainingUrgency,
} from "@/lib/entreprise/org-billing-model";
import { signOrgDocQuery, withSignedQuery } from "@/lib/entreprise/org-doc-signed-url";

export type OrgBillingTile = {
  kind: "devis" | "convention" | "invoice";
  state: "issued" | "action" | "upcoming";
  number: string | null;
  dateLabel: string | null;
  href: string | null;
  extraCount: number;
};

export type OrgBillingGroup = {
  id: string;
  title: string;
  proposalHref: string | null;
  amountHtCents: number | null;
  amountLabel: string;
  urgency: TrainingUrgency;
  chip: { label: string; tone: "green" | "amber" | "neutral" };
  signHref: string | null;
  zipHref: string;
  chain: { devis: OrgBillingTile; convention: OrgBillingTile; invoice: OrgBillingTile };
};

export type OrgBillingTimelineItem = {
  id: string;
  kind: OrgBillingDoc["kind"];
  number: string | null;
  title: string;
  issuedAt: string | null;
  statusLabel: string;
  amountHtCents: number | null;
  href: string;
};

export type OrgBillingHub = {
  year: number;
  billedHtCents: number | null;
  zipAllHref: string;
  csvHref: string;
  formationCount: number;
  documentCount: number;
  quotesToSign: { count: number; htCents: number | null };
  conventionsSigned: { count: number; htCents: number | null };
  invoices: { count: number; htCents: number | null };
  remainingToPayCents: number | null;
  billingInfo: {
    name: string;
    siret: string | null;
    addressLine: string | null;
    addressZip: string | null;
    addressCity: string | null;
  };
  groups: OrgBillingGroup[];
  timeline: OrgBillingTimelineItem[];
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function statusLabel(doc: OrgBillingDoc) {
  if (doc.kind === "devis") {
    if (doc.quoteStatus === "signe") return "Signé";
    if (doc.quoteStatus === "a_signer") return "À signer";
    if (doc.quoteStatus === "refuse") return "Refusé";
    if (doc.quoteStatus === "expire") return "Expiré";
    return "—";
  }
  if (doc.kind === "convention") {
    if (doc.quoteStatus === "signe") return "Signée";
    if (doc.quoteStatus === "a_signer") return "À signer";
    return doc.issuedAt ? "Transmise" : "—";
  }
  if (doc.paymentStatus === "payee") return "Payée";
  if (doc.paymentStatus === "en_retard") return "En retard";
  if (doc.paymentStatus === "a_regler") return "À régler";
  return "—";
}

function toTile(kind: OrgBillingTile["kind"], docs: OrgBillingDoc[]): OrgBillingTile {
  const latest = latestByIssued(docs);
  const extraCount = Math.max(0, docs.length - 1);
  if (!latest) {
    return { kind, state: "upcoming", number: null, dateLabel: null, href: null, extraCount: 0 };
  }
  return {
    kind,
    state: tileState(kind, latest),
    number: latest.number,
    dateLabel: shortDocDate(latest.issuedAt),
    href: latest.href,
    extraCount,
  };
}

export async function loadOrgBillingHub(
  service: SupabaseClient,
  orgId: string,
): Promise<OrgBillingHub> {
  const year = Number(parisDateKey(new Date().toISOString()).slice(0, 4));
  const emptyInfo = {
    name: "Entreprise",
    siret: null as string | null,
    addressLine: null as string | null,
    addressZip: null as string | null,
    addressCity: null as string | null,
  };

  const orgQuery = await service
    .from("organizations")
    .select("id, name, siret, address_line, address_zip, address_city")
    .eq("id", orgId)
    .maybeSingle();
  const billingInfo = {
    name: text(orgQuery.data?.name) || "Entreprise",
    siret: text(orgQuery.data?.siret) || null,
    addressLine: text(orgQuery.data?.address_line) || null,
    addressZip: text(orgQuery.data?.address_zip) || null,
    addressCity: text(orgQuery.data?.address_city) || null,
  };

  const { data: dossiers } = await service
    .from("formation_dossiers")
    .select("id, course_title, amount_ht_cents, amount_tva_cents, amount_ttc_cents, training_course_id")
    .eq("organization_id", orgId);

  const dossierRows = dossiers ?? [];
  const dossierIds = dossierRows.map((row) => String(row.id));
  const dossierById = new Map(dossierRows.map((row) => [String(row.id), row]));
  const courseIds = Array.from(
    new Set(dossierRows.map((row) => text(row.training_course_id)).filter(Boolean)),
  );

  const courseTitles = new Map<string, string>();
  if (courseIds.length) {
    const courses = await service.from("training_courses").select("id, title").in("id", courseIds);
    for (const course of courses.data ?? []) {
      courseTitles.set(String(course.id), text(course.title) || "Formation");
    }
  }

  const docs: OrgBillingDoc[] = [];

  if (dossierIds.length) {
    const docsFull = await service
      .from("formation_documents")
      .select(
        "id, dossier_id, kind, sent_at, signed_at, status, quote_number, quote_status, title, access_token",
      )
      .in("dossier_id", dossierIds)
      .in("kind", ["devis", "convention"]);
    const formationDocs =
      docsFull.error && /quote_status|quote_number|access_token/i.test(docsFull.error.message)
        ? await service
            .from("formation_documents")
            .select("id, dossier_id, kind, sent_at, signed_at, status, title")
            .in("dossier_id", dossierIds)
            .in("kind", ["devis", "convention"])
        : docsFull;

    for (const row of formationDocs.data ?? []) {
      const kind = text(row.kind);
      if (kind !== "devis" && kind !== "convention") continue;
      if (!isVisibleClientDocument({ kind, sentAt: row.sent_at ? String(row.sent_at) : null })) continue;
      const dossierId = String(row.dossier_id);
      const dossier = dossierById.get(dossierId);
      const courseId = dossier?.training_course_id ? String(dossier.training_course_id) : null;
      const quoteStatus =
        kind === "devis"
          ? deriveQuoteStatus({
              quoteStatus: "quote_status" in row ? text(row.quote_status) : null,
              signedAt: row.signed_at ? String(row.signed_at) : null,
              sentAt: row.sent_at ? String(row.sent_at) : null,
              status: text(row.status),
            })
          : deriveQuoteStatus({
              signedAt: row.signed_at ? String(row.signed_at) : null,
              sentAt: row.sent_at ? String(row.sent_at) : null,
              status: text(row.status),
            });
      const token = "access_token" in row ? text(row.access_token) : "";
      const query = signOrgDocQuery({ orgId, kind, id: dossierId });
      docs.push({
        id: String(row.id),
        kind,
        dossierId,
        trainingCourseId: courseId,
        title:
          courseId && courseTitles.get(courseId)
            ? courseTitles.get(courseId)!
            : text(dossier?.course_title) || "Formation",
        number: "quote_number" in row && row.quote_number ? String(row.quote_number) : null,
        issuedAt: row.sent_at ? String(row.sent_at) : null,
        amountHtCents: centsOrNull(dossier?.amount_ht_cents),
        amountTvaCents: centsOrNull(dossier?.amount_tva_cents),
        amountTtcCents: centsOrNull(dossier?.amount_ttc_cents),
        quoteStatus,
        paymentStatus: null,
        dueDate: null,
        href: withSignedQuery(`/api/dashboard/entreprise/documents/${kind}/${dossierId}/pdf`, query),
        signHref: token ? `/doc?token=${encodeURIComponent(token)}` : null,
      });
    }
  }

  const invoicesFull = await service
    .from("org_billing_documents")
    .select(
      "id, number, issued_at, due_at, due_date, paid_at, status, payment_status, amount_ht_cents, amount_tva_cents, amount_ttc_cents, formation_dossier_id, training_course_id, e_invoice_export_stub",
    )
    .eq("org_id", orgId)
    .eq("doc_type", "invoice")
    .order("issued_at", { ascending: false });
  const invoices =
    invoicesFull.error && /payment_status|due_date|training_course_id|e_invoice_export_stub|amount_tva/i.test(
      invoicesFull.error.message,
    )
      ? await service
          .from("org_billing_documents")
          .select(
            "id, number, issued_at, due_at, paid_at, status, amount_ht_cents, amount_ttc_cents, formation_dossier_id, e_invoice_export_stub",
          )
          .eq("org_id", orgId)
          .eq("doc_type", "invoice")
          .order("issued_at", { ascending: false })
      : invoicesFull;

  for (const row of invoices.data ?? []) {
    const stub = invoiceStub(row);
    const dossierId = row.formation_dossier_id ? String(row.formation_dossier_id) : null;
    const dossier = dossierId ? dossierById.get(dossierId) : undefined;
    const courseId =
      ("training_course_id" in row && row.training_course_id
        ? String(row.training_course_id)
        : null) ||
      (stub.training_course_id ? String(stub.training_course_id) : null) ||
      (dossier?.training_course_id ? String(dossier.training_course_id) : null);
    const query = signOrgDocQuery({ orgId, kind: "invoice", id: String(row.id) });
    const titleFromCourse = courseId ? courseTitles.get(courseId) : null;
    const titleFromDossier = dossier ? text(dossier.course_title) : "";
    docs.push({
      id: String(row.id),
      kind: "invoice",
      dossierId,
      trainingCourseId: courseId,
      title: titleFromCourse || titleFromDossier || (stub.object_label ? String(stub.object_label) : "Facture"),
      number: row.number ? String(row.number) : null,
      issuedAt: row.issued_at ? String(row.issued_at) : null,
      amountHtCents: centsOrNull(row.amount_ht_cents),
      amountTvaCents: centsOrNull(row.amount_tva_cents),
      amountTtcCents: centsOrNull(row.amount_ttc_cents),
      quoteStatus: null,
      paymentStatus: derivePaymentStatus({
        paymentStatus: "payment_status" in row ? text(row.payment_status) : null,
        paidAt: row.paid_at ? String(row.paid_at) : null,
        status: text(row.status),
        dueAt: row.due_at ? String(row.due_at) : null,
        dueDate: "due_date" in row && row.due_date ? String(row.due_date) : null,
      }),
      dueDate: "due_date" in row && row.due_date ? String(row.due_date).slice(0, 10) : row.due_at ? String(row.due_at).slice(0, 10) : null,
      href: withSignedQuery(`/api/dashboard/entreprise/factures/${row.id}/pdf`, query),
      signHref: null,
    });
  }

  const buckets = new Map<string, OrgBillingDoc[]>();
  for (const doc of docs) {
    const key = groupKeyFor(doc);
    buckets.set(key, [...(buckets.get(key) ?? []), doc]);
  }

  const groups: OrgBillingGroup[] = [];
  for (const [id, items] of buckets) {
    const devisDocs = items.filter((item) => item.kind === "devis");
    const conventionDocs = items.filter((item) => item.kind === "convention");
    const invoiceDocs = items.filter((item) => item.kind === "invoice");
    const devis = latestByIssued(devisDocs);
    const convention = latestByIssued(conventionDocs);
    const invoice = latestByIssued(invoiceDocs);
    const title = devis?.title || convention?.title || invoice?.title || "Formation";
    const amountHtCents =
      invoice?.amountHtCents ?? devis?.amountHtCents ?? convention?.amountHtCents ?? null;
    const urgency = urgencyForGroup({ devis, convention, invoice });
    const courseId = items.find((item) => item.trainingCourseId)?.trainingCourseId ?? null;
    const zipQuery = signOrgDocQuery({ orgId, kind: "zip", id });
    groups.push({
      id,
      title,
      proposalHref: courseId ? `/dashboard/entreprise/formations/propositions/${courseId}` : null,
      amountHtCents,
      amountLabel: formatHt(amountHtCents),
      urgency,
      chip: globalChip(urgency),
      signHref: devis?.signHref || devis?.href || null,
      zipHref: withSignedQuery(
        `/api/dashboard/entreprise/documents/export/zip?group=${encodeURIComponent(id)}`,
        zipQuery,
      ),
      chain: {
        devis: toTile("devis", devisDocs),
        convention: toTile("convention", conventionDocs),
        invoice: toTile("invoice", invoiceDocs),
      },
    });
  }

  const order: TrainingUrgency[] = ["a_signer", "a_regler", "en_cours", "terminee"];
  groups.sort((a, b) => {
    const d = order.indexOf(a.urgency) - order.indexOf(b.urgency);
    if (d !== 0) return d;
    return a.title.localeCompare(b.title, "fr");
  });

  const quotesToSign = docs.filter((doc) => doc.kind === "devis" && doc.quoteStatus === "a_signer");
  const conventionsSigned = docs.filter((doc) => doc.kind === "convention" && doc.quoteStatus === "signe");
  const invoiceDocs = docs.filter((doc) => doc.kind === "invoice");
  const yearInvoices = invoiceDocs.filter((doc) => (doc.issuedAt || "").startsWith(String(year)));

  const timeline: OrgBillingTimelineItem[] = [...docs]
    .sort((a, b) => (b.issuedAt || "").localeCompare(a.issuedAt || ""))
    .map((doc) => ({
      id: `${doc.kind}-${doc.id}`,
      kind: doc.kind,
      number: doc.number,
      title: doc.title,
      issuedAt: doc.issuedAt,
      statusLabel: statusLabel(doc),
      amountHtCents: doc.amountHtCents,
      href: doc.href,
    }));

  return {
    year,
    billedHtCents: sumKnownHt(yearInvoices),
    zipAllHref: withSignedQuery(
      "/api/dashboard/entreprise/documents/export/zip?group=all",
      signOrgDocQuery({ orgId, kind: "zip", id: "all" }),
    ),
    csvHref: withSignedQuery(
      "/api/dashboard/entreprise/documents/export/csv",
      signOrgDocQuery({ orgId, kind: "csv", id: "invoices" }),
    ),
    formationCount: groups.length,
    documentCount: docs.length,
    quotesToSign: { count: quotesToSign.length, htCents: sumKnownHt(quotesToSign) },
    conventionsSigned: { count: conventionsSigned.length, htCents: sumKnownHt(conventionsSigned) },
    invoices: { count: invoiceDocs.length, htCents: sumKnownHt(invoiceDocs) },
    remainingToPayCents: remainingToPayCents(invoiceDocs),
    billingInfo: orgQuery.data ? billingInfo : emptyInfo,
    groups,
    timeline,
  };
}
