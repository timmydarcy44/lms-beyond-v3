import { getServiceRoleClient } from "@/lib/supabase/server";
import { DEFAULT_PIPELINE_STAGES } from "@/lib/crm/pipeline-shared";
import { classifyOrganization } from "@/lib/control/policy";
import { findDuplicatePairs, loadCompanyDirectory } from "@/lib/control/companies";
import { looksLikeTestAccount, looksLikeTestDeal } from "@/lib/control/test-account";
import {
  isIncomingInboxDossier,
  isIncomingSurmesureInboxDossier,
} from "@/lib/formation-dossier/constants";
import {
  addCalendarDaysKey,
  canonicalStaffOwnerEmail,
  loadStaffDatedActions,
  parisTodayKey,
  type StaffDatedAction,
} from "@/lib/control/staff-action-reminders";
import { commitmentLabel, parseQuoteSnapshotFromNotes } from "@/lib/edge-site/pricing/quote-request";

export type TodayChannel = "linkedin" | "call" | "email" | "other";

export type TodayAction = {
  id: string;
  title: string;
  company: string;
  contact: string;
  date: string;
  channel: TodayChannel;
  ownerEmail: string;
  phone: string;
  email: string;
  linkedin: string;
  kind?: "pipeline" | "qualiopi" | "cfa";
  href?: string;
};

export type TodayStage = { slug: string; label: string; owners: string[] };

export type TodayAlert = { id: string; label: string; href: string; count: number };

export type TodayIncomingDemande = {
  id: string;
  organizationName: string;
  courseTitle: string;
  contactName: string;
  amountHtCents: number | null;
  source: string;
  updatedAt: string;
};

export type TodayAcceptedProposal = {
  id: string;
  organizationId: string;
  organizationName: string;
  courseTitle: string;
  acceptedAt: string;
};

export type TodaySaasQuote = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  monthlyCents: number;
  yearlyCents: number;
  commitment: string;
};

export type TodayHome = {
  firstName: string;
  email: string;
  todayKey: string;
  tomorrowKey: string;
  revenueCents: number | null;
  prospects: string[];
  opens: Array<{ ownerEmail: string; opened: boolean }>;
  actions: TodayAction[];
  stages: TodayStage[];
  alerts: TodayAlert[];
  incomingDemandes: TodayIncomingDemande[];
  incomingSurmesure: TodayIncomingDemande[];
  acceptedProposals: TodayAcceptedProposal[];
  saasQuotes: TodaySaasQuote[];
  cfa: {
    candidates: number;
    active: number;
    review: number;
    withoutCompany: number;
  };
};

const STAGE_LABELS: Record<string, string> = {
  a_appeler: "À appeler",
  mail_envoye_catalogue: "Catalogue envoyé",
  presentation_programmee: "Présentation prévue",
  demo_realisee: "Démo faite",
  proposition_a_faire: "Proposition à faire",
  proposition_envoyee: "Proposition envoyée",
  proposition_signee: "Proposition signée",
  reussi: "Réussi",
  client_actif: "Client actif",
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

async function loadDealRows(db: NonNullable<ReturnType<typeof getServiceRoleClient>>): Promise<Array<Record<string, unknown>>> {
  const selects = [
    "id, company_name, contact_first_name, contact_last_name, email, phone, contact_linkedin, stage_slug, organization_id, contact_owner_email, next_action, next_action_date, approach_channel, pipeline_type, catalog_email_sent_at, catalog_email_opened_at, naf_code, is_test",
    "id, company_name, contact_first_name, contact_last_name, email, phone, contact_linkedin, stage_slug, organization_id, contact_owner_email, next_action, next_action_date, approach_channel, pipeline_type, catalog_email_sent_at, catalog_email_opened_at, naf_code",
    "id, company_name, contact_first_name, contact_last_name, email, phone, stage_slug, organization_id, contact_owner_email, next_action, next_action_date, pipeline_type",
  ];
  for (const columns of selects) {
    const result = await db.from("crm_pipeline_deals").select(columns).limit(1000);
    if (!result.error) return (result.data ?? []) as unknown as Array<Record<string, unknown>>;
  }
  return [];
}

function channelOf(action: string, approach: string): TodayChannel {
  const blob = `${action} ${approach}`.toLowerCase();
  if (blob.includes("linkedin")) return "linkedin";
  if (blob.includes("appel") || blob.includes("telephone") || blob.includes("téléphone")) return "call";
  if (blob.includes("mail") || blob.includes("e-mail") || blob.includes("email")) return "email";
  if (approach === "linkedin") return "linkedin";
  if (approach === "telephone") return "call";
  return "other";
}

export async function loadTodayHome(user: { email?: string | null; user_metadata?: Record<string, unknown> }): Promise<TodayHome> {
  const email = canonicalStaffOwnerEmail(text(user.email));
  const metaName = text(user.user_metadata?.full_name) || text(user.user_metadata?.name);
  const firstName = (metaName || email.split("@")[0] || "toi").split(/[\s.]+/)[0] || "toi";
  const db = getServiceRoleClient();
  const todayKey = parisTodayKey();
  const tomorrowKey = addCalendarDaysKey(todayKey, 1);
  const empty: TodayHome = {
    firstName,
    email,
    todayKey,
    tomorrowKey,
    revenueCents: null,
    prospects: [],
    opens: [],
    actions: [],
    stages: DEFAULT_PIPELINE_STAGES.filter((stage) => stage.slug !== "echec").map((stage) => ({
      slug: stage.slug,
      label: STAGE_LABELS[stage.slug] ?? stage.label,
      owners: [],
    })),
    alerts: [],
    incomingDemandes: [],
    incomingSurmesure: [],
    acceptedProposals: [],
    saasQuotes: [],
    cfa: { candidates: 0, active: 0, review: 0, withoutCompany: 0 },
  };
  if (!db) return empty;

  try {
  const [dealRows, orgsQuery, invoicesQuery, expertsQuery, applicationsQuery, placementsQuery, dossiersQuery] = await Promise.all([
    loadDealRows(db),
    db.from("organizations").select("id, slug, kind, is_test"),
    db.from("org_billing_documents").select("org_id, doc_type, status, issued_at, due_at, amount_ht_cents"),
    db.from("experts").select("id, email").or("review_status.eq.pending_review,review_status.is.null"),
    db.from("cfa_applications").select("id, status, email, first_name, last_name"),
    db.from("apprentice_placements").select("apprentice_id, status"),
    db
      .from("formation_dossiers")
      .select(
        "id, organization_id, course_title, contact_name, amount_ht_cents, source, status, notes, updated_at",
      )
      .in("source", ["dashboard_request", "site_request", "surmesure_request"])
      .eq("status", "qualification")
      .order("updated_at", { ascending: false })
      .limit(40),
  ]);

  let orgRows = (orgsQuery.error ? [] : orgsQuery.data ?? []) as Array<Record<string, unknown>>;
  if (orgsQuery.error) {
    const retry = await db.from("organizations").select("id, slug");
    orgRows = (retry.error ? [] : retry.data ?? []) as Array<Record<string, unknown>>;
  }
  const demoOrgIds = new Set(
    orgRows
      .filter((org) => org.is_test === true || text(org.kind) === "demo" || classifyOrganization(text(org.slug)).kind === "demo")
      .map((org) => text(org.id)),
  );

  const deals = dealRows.filter((deal) => {
    if (text(deal.pipeline_type) === "btoc") return false;
    if (text(deal.stage_slug) === "echec") return false;
    if (looksLikeTestDeal({ company_name: text(deal.company_name), email: text(deal.email), is_test: deal.is_test === true })) return false;
    const orgId = text(deal.organization_id);
    return !orgId || !demoOrgIds.has(orgId);
  });

  const stages = empty.stages.map((stage) => ({
    ...stage,
    owners: deals.filter((deal) => text(deal.stage_slug) === stage.slug).map((deal) => text(deal.contact_owner_email).toLowerCase()),
  }));
  const knownStages = new Set(stages.map((stage) => stage.slug));
  const otherOwners = deals
    .filter((deal) => !knownStages.has(text(deal.stage_slug)))
    .map((deal) => text(deal.contact_owner_email).toLowerCase());
  if (otherOwners.length > 0) stages.push({ slug: "autre", label: "Autre", owners: otherOwners });

  const extraStaff = await loadStaffDatedActions(db).catch(() => [] as StaffDatedAction[]);
  const extraActions: TodayAction[] = extraStaff
    .filter((item) => item.source !== "pipeline")
    .map((item) => ({
      id: `${item.source}:${item.sourceId}`,
      title: item.title,
      company: item.company,
      contact: item.contact,
      date: item.dueDate,
      channel: channelOf(item.channelHint, ""),
      ownerEmail: item.ownerEmail,
      phone: item.phone,
      email: item.email,
      linkedin: item.linkedin,
      kind: item.source,
      href: item.href,
    }));
  const actions: TodayAction[] = deals
    .filter((deal) => text(deal.next_action_date))
    .map((deal) => ({
      id: text(deal.id),
      title: text(deal.next_action) || "Action à faire",
      kind: "pipeline" as const,
      href: `/super/crm/pipeline-btob/${text(deal.id)}`,
      company: text(deal.company_name) || "Entreprise",
      contact: `${text(deal.contact_first_name)} ${text(deal.contact_last_name)}`.trim(),
      date: text(deal.next_action_date).slice(0, 10),
      channel: channelOf(text(deal.next_action), text(deal.approach_channel)),
      ownerEmail: canonicalStaffOwnerEmail(text(deal.contact_owner_email)),
      phone: text(deal.phone),
      email: text(deal.email),
      linkedin: text(deal.contact_linkedin),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  actions.push(...extraActions);
  actions.sort((a, b) => a.date.localeCompare(b.date));

  const month = new Date().toISOString().slice(0, 7);
  let revenueCents: number | null = null;
  let overdueInvoices = 0;
  if (!invoicesQuery.error) {
    const today = new Date().toISOString().slice(0, 10);
    let monthTotal = 0;
    let monthDocs = 0;
    for (const doc of invoicesQuery.data ?? []) {
      if (demoOrgIds.has(text(doc.org_id))) continue;
      const type = text(doc.doc_type);
      const status = text(doc.status);
      const issued = text(doc.issued_at).slice(0, 7);
      if ((type === "invoice" || type === "credit_note") && issued === month && ["issued", "paid", "overdue"].includes(status)) {
        const amount = Number(doc.amount_ht_cents ?? 0);
        monthTotal += type === "credit_note" ? -amount : amount;
        monthDocs += 1;
      }
      const due = text(doc.due_at).slice(0, 10);
      if (type === "invoice" && (status === "overdue" || (status === "issued" && due && due < today))) overdueInvoices += 1;
    }
    if (monthDocs > 0) revenueCents = monthTotal;
  }

  const applications = (applicationsQuery.error ? [] : applicationsQuery.data ?? []).filter(
    (row) => !looksLikeTestAccount({ email: text(row.email), name: `${text(row.first_name)} ${text(row.last_name)}` }),
  );
  const placed = new Set(
    ((placementsQuery.error ? [] : placementsQuery.data) ?? [])
      .filter((row) => {
        const status = text(row.status);
        return status === "" || status === "pending" || status === "active";
      })
      .map((row) => text(row.apprentice_id)),
  );
  const living = applications.filter((row) => text(row.status) !== "rejected");
  const cfa = {
    candidates: living.length,
    active: living.filter((row) => ["admitted", "contract"].includes(text(row.status))).length,
    review: living.filter((row) => text(row.status) === "review").length,
    withoutCompany: placementsQuery.error
      ? 0
      : living.filter((row) => ["admitted", "review", "administrative"].includes(text(row.status)) && !placed.has(text(row.id))).length,
  };

  const directory = await loadCompanyDirectory().catch(() => ({ items: [], schemaReady: false }));
  const duplicates = findDuplicatePairs(directory.items.filter((item) => !item.isDemo)).length;
  const nafMissing = deals.some((deal) => "naf_code" in deal)
    ? deals.filter((deal) => !text(deal.naf_code)).length
    : 0;
  const expertsPending = expertsQuery.error
    ? 0
    : (expertsQuery.data ?? []).filter((row) => !looksLikeTestAccount({ email: text((row as { email?: string }).email) })).length;
  const testAccounts = demoOrgIds.size;

  const incomingRows = (dossiersQuery.error ? [] : dossiersQuery.data ?? []) as Array<
    Record<string, unknown>
  >;
  const incomingOrgIds = Array.from(
    new Set(incomingRows.map((row) => text(row.organization_id)).filter(Boolean)),
  );
  const incomingOrgNames = new Map<string, string>();
  if (incomingOrgIds.length) {
    const { data: incomingOrgs } = await db
      .from("organizations")
      .select("id, name")
      .in("id", incomingOrgIds);
    for (const org of incomingOrgs ?? []) {
      incomingOrgNames.set(text(org.id), text(org.name) || "Entreprise");
    }
  }
  const mapIncoming = (row: Record<string, unknown>): TodayIncomingDemande => ({
    id: text(row.id),
    organizationName: incomingOrgNames.get(text(row.organization_id)) || "Entreprise",
    courseTitle: text(row.course_title) || "Formation",
    contactName: text(row.contact_name),
    amountHtCents: row.amount_ht_cents != null ? Number(row.amount_ht_cents) : null,
    source: text(row.source),
    updatedAt: text(row.updated_at),
  });
  const incomingDemandes = incomingRows.filter((row) => isIncomingInboxDossier(row)).map(mapIncoming);
  const incomingSurmesure = incomingRows
    .filter((row) => isIncomingSurmesureInboxDossier(row))
    .map(mapIncoming);

  const since = new Date();
  since.setDate(since.getDate() - 30);
  const acceptedQuery = await db
    .from("training_courses")
    .select("id, organization_id, title, proposal_accepted_at")
    .eq("source", "surmesure")
    .eq("proposal_status", "accepted")
    .gte("proposal_accepted_at", since.toISOString())
    .order("proposal_accepted_at", { ascending: false })
    .limit(20);
  const acceptedRows = (acceptedQuery.error ? [] : acceptedQuery.data ?? []) as Array<
    Record<string, unknown>
  >;
  const acceptedOrgIds = Array.from(
    new Set(acceptedRows.map((row) => text(row.organization_id)).filter(Boolean)),
  );
  const acceptedOrgNames = new Map<string, string>(incomingOrgNames);
  const missingOrgIds = acceptedOrgIds.filter((id) => !acceptedOrgNames.has(id));
  if (missingOrgIds.length) {
    const { data: acceptedOrgs } = await db
      .from("organizations")
      .select("id, name")
      .in("id", missingOrgIds);
    for (const org of acceptedOrgs ?? []) {
      acceptedOrgNames.set(text(org.id), text(org.name) || "Entreprise");
    }
  }
  const acceptedProposals: TodayAcceptedProposal[] = acceptedRows
    .filter((row) => !demoOrgIds.has(text(row.organization_id)))
    .map((row) => ({
      id: text(row.id),
      organizationId: text(row.organization_id),
      organizationName: acceptedOrgNames.get(text(row.organization_id)) || "Entreprise",
      courseTitle: text(row.title) || "Formation sur-mesure",
      acceptedAt: text(row.proposal_accepted_at),
    }));

  const saasQuery = await db
    .from("crm_pipeline_deals")
    .select("id, company_name, contact_first_name, contact_last_name, email, phone, notes, stage_slug, source")
    .eq("source", "tarifs")
    .eq("stage_slug", "proposition_a_faire")
    .limit(20);
  const saasQuotes: TodaySaasQuote[] = ((saasQuery.error ? [] : saasQuery.data) ?? []).map((row) => {
    const snapshot = parseQuoteSnapshotFromNotes(text(row.notes));
    return {
      id: text(row.id),
      companyName: text(row.company_name) || "Entreprise",
      contactName: `${text(row.contact_first_name)} ${text(row.contact_last_name)}`.trim(),
      email: text(row.email),
      phone: text(row.phone),
      monthlyCents: snapshot?.quote.monthlyCents ?? 0,
      yearlyCents: snapshot?.quote.yearlyCents ?? 0,
      commitment: snapshot ? commitmentLabel(snapshot.input.commitment) : "",
    };
  });

  const alerts: TodayAlert[] = [
    {
      id: "saas-quotes",
      label: "devis SaaS à créer",
      href: "/super#saas-quotes",
      count: saasQuotes.length,
    },
    {
      id: "incoming",
      label: "demandes de formation",
      href: "/super/crm/demandes",
      count: incomingDemandes.length,
    },
    {
      id: "incoming-surmesure",
      label: "demandes sur-mesure",
      href: "/super/crm/demandes-surmesure",
      count: incomingSurmesure.length,
    },
    {
      id: "accepted",
      label: "propositions acceptées",
      href: "/super#accepted-proposals",
      count: acceptedProposals.length,
    },
    { id: "duplicates", label: "doublons à comparer", href: "/super/entreprises/doublons", count: duplicates },
    { id: "experts", label: "experts à valider", href: "/super/experts?status=pending_review", count: expertsPending },
    { id: "tests", label: "comptes de test", href: "/super/entreprises", count: testAccounts },
    { id: "naf", label: "codes NAF à vérifier", href: "/super/crm/pipeline", count: nafMissing },
    { id: "invoices", label: "factures en retard", href: "/super/chiffre-affaires", count: overdueInvoices },
  ].filter((alert) => alert.count > 0);

  return {
    firstName,
    email,
    todayKey,
    tomorrowKey,
    revenueCents,
    prospects: deals.map((deal) => text(deal.contact_owner_email).toLowerCase()),
    opens: deals
      .filter((deal) => text(deal.catalog_email_sent_at))
      .map((deal) => ({ ownerEmail: text(deal.contact_owner_email).toLowerCase(), opened: Boolean(text(deal.catalog_email_opened_at)) })),
    actions,
    stages,
    alerts,
    incomingDemandes,
    incomingSurmesure,
    acceptedProposals,
    saasQuotes,
    cfa,
  };
  } catch {
    return empty;
  }
}
