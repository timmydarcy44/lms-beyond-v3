import type { SupabaseClient } from "@supabase/supabase-js";

export type UnlinkedBillingDocument = {
  id: string;
  orgId: string;
  orgName: string | null;
  number: string | null;
  issuedAt: string | null;
  objectLabel: string | null;
  quoteNumber: string | null;
  trainingCourseId: string | null;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function stubOf(row: { e_invoice_export_stub?: unknown }) {
  const raw = row.e_invoice_export_stub;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>;
  return {};
}

/**
 * Rattache uniquement sur identifiants (dossier, n° devis unique, cours unique).
 * Jamais sur le titre / object_label.
 */
export async function attachBillingDocumentsWhereSafe(service: SupabaseClient) {
  const invoices = await service
    .from("org_billing_documents")
    .select("id, org_id, number, issued_at, formation_dossier_id, training_course_id, e_invoice_export_stub")
    .eq("doc_type", "invoice")
    .is("formation_dossier_id", null);

  const attached: string[] = [];
  const skippedTitleOnly: string[] = [];

  for (const row of invoices.data ?? []) {
    const stub = stubOf(row);
    const quoteNumber = text(stub.quote_number);
    const stubDossier = text(stub.formation_dossier_id);
    const stubCourse = text(stub.training_course_id) || text(row.training_course_id);
    if (text(stub.object_label) && !stubDossier && !quoteNumber && !stubCourse) {
      skippedTitleOnly.push(String(row.id));
    }

    if (stubDossier) {
      const { data: dossier } = await service
        .from("formation_dossiers")
        .select("id")
        .eq("id", stubDossier)
        .eq("organization_id", row.org_id)
        .maybeSingle();
      if (dossier?.id) {
        await service.from("org_billing_documents").update({ formation_dossier_id: dossier.id }).eq("id", row.id);
        attached.push(String(row.id));
        continue;
      }
    }

    if (quoteNumber) {
      const docs = await service
        .from("formation_documents")
        .select("dossier_id")
        .eq("kind", "devis")
        .eq("quote_number", quoteNumber);
      const dossierIds = Array.from(new Set((docs.data ?? []).map((item) => String(item.dossier_id)).filter(Boolean)));
      if (dossierIds.length) {
        const dossiers = await service
          .from("formation_dossiers")
          .select("id")
          .eq("organization_id", row.org_id)
          .in("id", dossierIds);
        const unique = (dossiers.data ?? []).map((item) => String(item.id));
        if (unique.length === 1) {
          await service.from("org_billing_documents").update({ formation_dossier_id: unique[0] }).eq("id", row.id);
          attached.push(String(row.id));
        }
      }
    }
  }

  return { attached: attached.length, skippedTitleOnly: skippedTitleOnly.length };
}

export async function listUnlinkedBillingDocuments(service: SupabaseClient): Promise<UnlinkedBillingDocument[]> {
  const invoices = await service
    .from("org_billing_documents")
    .select("id, org_id, number, issued_at, formation_dossier_id, training_course_id, e_invoice_export_stub")
    .eq("doc_type", "invoice")
    .is("formation_dossier_id", null)
    .order("issued_at", { ascending: false })
    .limit(200);
  if (invoices.error) return [];

  const orgIds = Array.from(new Set((invoices.data ?? []).map((row) => String(row.org_id))));
  const names = new Map<string, string>();
  if (orgIds.length) {
    const orgs = await service.from("organizations").select("id, name").in("id", orgIds);
    for (const org of orgs.data ?? []) names.set(String(org.id), text(org.name));
  }

  return (invoices.data ?? []).map((row) => {
    const stub = stubOf(row);
    return {
      id: String(row.id),
      orgId: String(row.org_id),
      orgName: names.get(String(row.org_id)) || null,
      number: row.number ? String(row.number) : null,
      issuedAt: row.issued_at ? String(row.issued_at) : null,
      objectLabel: text(stub.object_label) || null,
      quoteNumber: text(stub.quote_number) || null,
      trainingCourseId: text(stub.training_course_id) || (row.training_course_id ? String(row.training_course_id) : null),
    };
  });
}
