import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import {
  classifyFormationFunding,
  type PdcFunding,
} from "@/lib/entreprise/pdc";
import {
  computePdcCockpit,
  emptyPdcCockpit,
  type PdcBudgetHistoryEntry,
  type PdcCockpit,
  type PdcCockpitInputAction,
  type PdcNamedPerson,
} from "@/lib/entreprise/pdc-cockpit";
import { parseDurationHours } from "@/lib/entreprise/parcours-estimate";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type { PdcCockpit as PdcSnapshot };

function yearOf(iso: string | null): number | null {
  if (!iso) return null;
  const date = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.getFullYear();
}

function personName(row: {
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email?: string | null;
}): string {
  const composed = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return composed || String(row.full_name ?? "").trim() || String(row.email ?? "").trim() || "Participant";
}

function durationMinutesFromLabel(raw: string | null | undefined): number | null {
  const hours = parseDurationHours(raw);
  if (hours == null || hours <= 0) return null;
  return Math.round(hours * 60);
}

export async function loadPdcSnapshot(
  orgId: string,
  year: number,
  options?: { readOnly?: boolean; now?: Date },
): Promise<{ snapshot: PdcCockpit; error?: string }> {
  const empty = emptyPdcCockpit(year, orgId);
  const service = getServiceRoleClient();
  if (!service) {
    return { snapshot: { ...empty, readOnly: Boolean(options?.readOnly) }, error: "Service indisponible" };
  }

  const now = options?.now ?? new Date();
  const currentYear = now.getFullYear();

  const [budgetRes, externalFull, invoicesFull, employeesRes, budgetYears, externalYears] = await Promise.all([
    service
      .from("organization_pdc_budgets")
      .select("amount_cents")
      .eq("organization_id", orgId)
      .eq("year", year)
      .maybeSingle(),
    service
      .from("organization_pdc_external_actions")
      .select(
        "id, title, amount_cents, funding, participants, created_at, duration_minutes, organism, scheduled_at, status",
      )
      .eq("organization_id", orgId)
      .eq("year", year)
      .order("created_at", { ascending: false }),
    service
      .from("org_billing_documents")
      .select(
        "id, number, issued_at, amount_ht_cents, sale_type, status, formation_dossier_id, e_invoice_export_stub",
      )
      .eq("org_id", orgId)
      .eq("doc_type", "invoice")
      .order("issued_at", { ascending: false })
      .limit(400),
    service.from("employees").select("id, status").eq("company_id", orgId),
    service.from("organization_pdc_budgets").select("year").eq("organization_id", orgId),
    service.from("organization_pdc_external_actions").select("year").eq("organization_id", orgId),
  ]);

  const migrationMissing =
    (budgetRes.error && /organization_pdc_budgets|schema cache/i.test(budgetRes.error.message)) ||
    (externalFull.error && /organization_pdc_external_actions|schema cache/i.test(externalFull.error.message));
  if (migrationMissing) {
    return {
      snapshot: { ...empty, readOnly: Boolean(options?.readOnly) },
      error: "Pilotage indisponible (migration PDC à appliquer).",
    };
  }

  const externalRes =
    externalFull.error && /duration_minutes|organism|scheduled_at|status/i.test(externalFull.error.message)
      ? await service
          .from("organization_pdc_external_actions")
          .select("id, title, amount_cents, funding, participants, created_at")
          .eq("organization_id", orgId)
          .eq("year", year)
          .order("created_at", { ascending: false })
      : externalFull;

  const invoices =
    invoicesFull.error && /formation_dossier_id/i.test(invoicesFull.error.message)
      ? await service
          .from("org_billing_documents")
          .select("id, number, issued_at, amount_ht_cents, sale_type, status, e_invoice_export_stub")
          .eq("org_id", orgId)
          .eq("doc_type", "invoice")
          .order("issued_at", { ascending: false })
          .limit(400)
      : invoicesFull;

  const invoiceRows = invoices.error ? [] : (invoices.data ?? []);
  const billedByDossier = new Map<string, { ht: number; lastNumber: string | null; lastId: string | null }>();

  const dossiersRes = await service
    .from("formation_dossiers")
    .select(
      "id, course_title, funding_type, status, training_course_id, amount_ht_cents, created_at",
    )
    .eq("organization_id", orgId)
    .limit(400);

  const dossiers = dossiersRes.error ? [] : (dossiersRes.data ?? []);
  const dossierById = new Map(dossiers.map((row) => [String(row.id), row]));
  const allDossierIds = dossiers.map((row) => String(row.id));

  const docsRes = allDossierIds.length
    ? await service
        .from("formation_documents")
        .select("dossier_id, kind, signed_at, sent_at, quote_number, file_url, status")
        .in("dossier_id", allDossierIds)
        .in("kind", ["devis", "convention", "attestation", "facture"])
    : { data: [] as Array<Record<string, unknown>>, error: null };

  const docsByDossier = new Map<string, Array<Record<string, unknown>>>();
  for (const row of docsRes.data ?? []) {
    const key = String((row as { dossier_id?: string }).dossier_id ?? "");
    const list = docsByDossier.get(key) ?? [];
    list.push(row as Record<string, unknown>);
    docsByDossier.set(key, list);
  }

  const courseIds = [
    ...new Set(
      dossiers
        .map((row) => (row.training_course_id ? String(row.training_course_id) : ""))
        .filter(Boolean),
    ),
  ];
  const coursesRes = courseIds.length
    ? await service.from("training_courses").select("id, duration").in("id", courseIds)
    : { data: [] as Array<{ id: string; duration?: string | null }> };
  const durationByCourse = new Map(
    (coursesRes.data ?? []).map((row) => [String(row.id), durationMinutesFromLabel(row.duration)]),
  );

  const participantsRes = allDossierIds.length
    ? await service
        .from("formation_participants")
        .select("id, dossier_id, profile_id")
        .in("dossier_id", allDossierIds)
    : { data: [] as Array<{ id: string; dossier_id: string; profile_id: string }>, error: null };
  const participantRows = participantsRes.error ? [] : (participantsRes.data ?? []);
  const profileIds = [...new Set(participantRows.map((row) => String(row.profile_id)).filter(Boolean))];
  const profilesRes = profileIds.length
    ? await service
        .from("profiles")
        .select("id, first_name, last_name, full_name, email")
        .in("id", profileIds)
    : { data: [] as Array<{ id: string; first_name?: string | null; last_name?: string | null; full_name?: string | null; email?: string | null }> };
  const profileById = new Map((profilesRes.data ?? []).map((row) => [String(row.id), row]));
  const participantsByDossier = new Map<string, PdcNamedPerson[]>();
  for (const row of participantRows) {
    const dossierId = String(row.dossier_id);
    const profile = profileById.get(String(row.profile_id));
    const person: PdcNamedPerson = {
      id: String(row.profile_id || row.id),
      name: profile ? personName(profile) : "Participant",
    };
    const list = participantsByDossier.get(dossierId) ?? [];
    list.push(person);
    participantsByDossier.set(dossierId, list);
  }

  const eventsRes = await service
    .from("organization_pdc_budget_events")
    .select("amount_cents, previous_amount_cents, actor_user_id, created_at")
    .eq("organization_id", orgId)
    .eq("year", year)
    .order("created_at", { ascending: false })
    .limit(20);

  const actorIds = [
    ...new Set(
      (eventsRes.data ?? [])
        .map((row) => (row.actor_user_id ? String(row.actor_user_id) : ""))
        .filter(Boolean),
    ),
  ];
  const actorsRes = actorIds.length
    ? await service.from("profiles").select("id, first_name, last_name, full_name, email").in("id", actorIds)
    : { data: [] as Array<{ id: string; first_name?: string | null; last_name?: string | null; full_name?: string | null; email?: string | null }> };
  const actorById = new Map((actorsRes.data ?? []).map((row) => [String(row.id), row]));
  const budgetHistory: PdcBudgetHistoryEntry[] = (eventsRes.error ? [] : eventsRes.data ?? []).map((row) => {
    const actor = row.actor_user_id ? actorById.get(String(row.actor_user_id)) : undefined;
    return {
      amountCents: Number(row.amount_cents) || 0,
      previousAmountCents: row.previous_amount_cents == null ? null : Number(row.previous_amount_cents) || 0,
      actorName: actor ? personName(actor) : null,
      createdAt: String(row.created_at),
    };
  });

  const actions: PdcCockpitInputAction[] = [];
  const availableYears = new Set<number>([year, currentYear]);
  for (const row of budgetYears.data ?? []) availableYears.add(Number(row.year));
  for (const row of externalYears.data ?? []) availableYears.add(Number(row.year));

  for (const row of invoiceRows) {
    const status = String(row.status ?? "").toLowerCase();
    if (["draft", "cancelled", "canceled", "void"].includes(status)) continue;
    const saleType = String(row.sale_type ?? "formation").toLowerCase();
    if (saleType && saleType !== "formation") continue;
    const issuedAt = row.issued_at ? String(row.issued_at) : null;
    const y = yearOf(issuedAt);
    if (y != null) availableYears.add(y);
    if (y != null && y !== year) continue;
    const stub = invoiceStub(row);
    const dossierId = String(
      (row as { formation_dossier_id?: string | null }).formation_dossier_id ||
        stub.formation_dossier_id ||
        "",
    ).trim();
    const dossier = dossierId ? dossierById.get(dossierId) : undefined;
    const title =
      String(stub.object_label ?? "").trim() ||
      String(dossier?.course_title ?? "").trim() ||
      String(row.number ?? "Facture Byound");
    const funding = classifyFormationFunding(String(dossier?.funding_type ?? stub.funding_type ?? ""));
    const ht = Number(row.amount_ht_cents) || 0;
    if (dossierId) {
      const prev = billedByDossier.get(dossierId) ?? { ht: 0, lastNumber: null, lastId: null };
      billedByDossier.set(dossierId, {
        ht: prev.ht + ht,
        lastNumber: row.number ? String(row.number) : prev.lastNumber,
        lastId: String(row.id),
      });
    }
    const docs = (docsByDossier.get(dossierId) ?? []).map((doc) => ({
      kind: String(doc.kind ?? ""),
      label: String(doc.kind ?? "Document"),
      href: doc.file_url ? String(doc.file_url) : dossierId ? `/dashboard/entreprise/formations/suivi/${dossierId}` : "/dashboard/entreprise/formations/documents",
    }));
    if (row.number) {
      docs.unshift({
        kind: "facture",
        label: `Facture ${row.number}`,
        href: "/dashboard/entreprise/formations/documents",
      });
    }
    actions.push({
      id: `invoice-${row.id}`,
      title,
      source: "byound",
      kind: "invoice",
      funding,
      amountCents: ht,
      date: issuedAt,
      invoiceNumber: row.number ? String(row.number) : null,
      dossierId: dossierId || null,
      dossierStatus: dossier?.status ? String(dossier.status) : null,
      participants: dossierId ? participantsByDossier.get(dossierId) ?? [] : [],
      durationMinutes: dossier?.training_course_id
        ? durationByCourse.get(String(dossier.training_course_id)) ?? null
        : null,
      documents: docs,
    });
  }

  for (const dossier of dossiers) {
    const dossierId = String(dossier.id);
    const docs = docsByDossier.get(dossierId) ?? [];
    const devis = docs.find((doc) => String(doc.kind) === "devis");
    const convention = docs.find((doc) => String(doc.kind) === "convention");
    const signedAt = devis?.signed_at
      ? String(devis.signed_at)
      : convention?.signed_at
        ? String(convention.signed_at)
        : null;
    if (!signedAt) continue;
    const y = yearOf(signedAt) ?? yearOf(dossier.created_at ? String(dossier.created_at) : null);
    if (y != null) availableYears.add(y);
    if (y != null && y !== year) continue;
    const billed = billedByDossier.get(dossierId)?.ht ?? 0;
    const quoteHt = Number(dossier.amount_ht_cents) || 0;
    const remaining = Math.max(0, quoteHt - billed);
    if (remaining <= 0) continue;
    const funding = classifyFormationFunding(String(dossier.funding_type ?? ""));
    const documents = docs.map((doc) => ({
      kind: String(doc.kind ?? ""),
      label: String(doc.kind ?? "Document"),
      href: doc.file_url
        ? String(doc.file_url)
        : `/dashboard/entreprise/formations/suivi/${dossierId}`,
    }));
    documents.push({
      kind: "devis",
      label: "Devis et factures",
      href: "/dashboard/entreprise/formations/documents",
    });
    actions.push({
      id: `quote-${dossierId}`,
      title: String(dossier.course_title ?? "").trim() || "Formation Byound",
      source: "byound",
      kind: "signed_quote",
      funding,
      amountCents: remaining,
      date: signedAt,
      quoteNumber: devis?.quote_number ? String(devis.quote_number) : null,
      dossierId,
      dossierStatus: dossier.status ? String(dossier.status) : null,
      participants: participantsByDossier.get(dossierId) ?? [],
      durationMinutes: dossier.training_course_id
        ? durationByCourse.get(String(dossier.training_course_id)) ?? null
        : null,
      documents,
    });
  }

  for (const row of externalRes.data ?? []) {
    const extra = row as {
      duration_minutes?: number | null;
      organism?: string | null;
      scheduled_at?: string | null;
      status?: string | null;
    };
    const participants = Array.isArray(row.participants)
      ? (row.participants as Array<{ id?: string; name?: string }>)
          .map((item) => ({
            id: String(item.id ?? ""),
            name: String(item.name ?? "").trim(),
          }))
          .filter((item) => item.name)
      : [];
    const rawFunding = String(row.funding ?? "pdc");
    const funding: PdcFunding =
      rawFunding === "opco" ? "opco" : rawFunding === "other" ? "other" : "pdc";
    const scheduled = extra.scheduled_at ? String(extra.scheduled_at) : row.created_at ? String(row.created_at) : null;
    actions.push({
      id: String(row.id),
      title: String(row.title ?? "").trim() || "Formation externe",
      source: "external",
      kind: "external",
      funding,
      amountCents: Number(row.amount_cents) || 0,
      date: scheduled,
      organism: extra.organism ?? null,
      participants,
      durationMinutes: extra.duration_minutes != null ? Number(extra.duration_minutes) : null,
      realized: extra.status ? extra.status !== "planned" : true,
    });
  }

  let employeeRows = employeesRes.error ? [] : employeesRes.data ?? [];
  if (employeesRes.error && /status/i.test(employeesRes.error.message)) {
    const retry = await service.from("employees").select("id").eq("company_id", orgId);
    employeeRows = (retry.data ?? []).map((row) => ({ id: String(row.id), status: "active" }));
  }
  const activeEmployeeCount = employeeRows.filter((row) => {
    const status = String(row.status ?? "active").toLowerCase();
    return status === "active" || status === "" || status === "actif";
  }).length;

  const hasEnvelope = Boolean(budgetRes.data);
  const snapshot = computePdcCockpit(year, orgId, {
    now,
    budgetCents: hasEnvelope ? Number(budgetRes.data?.amount_cents) || 0 : null,
    actions,
    activeEmployeeCount,
    availableYears: [...availableYears],
    budgetHistory,
    readOnly: Boolean(options?.readOnly),
  });

  return { snapshot };
}
