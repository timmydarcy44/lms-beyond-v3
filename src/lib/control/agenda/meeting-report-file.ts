import { isUuid } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const AGENDA_REPORT_MARKER = (eventId: string) => `[[agenda:${eventId}]]`;

const STOPWORDS = new Set([
  "rendez",
  "vous",
  "visite",
  "visio",
  "appel",
  "meeting",
  "stade",
  "club",
  "france",
  "calvados",
  "normand",
  "normandie",
  "sas",
  "sarl",
  "sa",
  "groupe",
]);

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

export type AgendaMeetingReport = {
  id: string;
  eventId: string;
  title: string;
  startsAt: string;
  body: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeCompanyLabel(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function distinctiveNameTokens(value: string) {
  return normalizeCompanyLabel(value)
    .split(" ")
    .filter((token) => token.length >= 5 && !STOPWORDS.has(token));
}

export function agendaEventMatchesCompany(eventBlob: string, companyName: string) {
  const blob = normalizeCompanyLabel(eventBlob);
  const name = normalizeCompanyLabel(companyName);
  if (!blob || !name) return false;
  if (blob.includes(name) || name.includes(blob)) return true;
  const tokens = distinctiveNameTokens(companyName);
  if (!tokens.length) return blob.includes(name.slice(0, Math.min(12, name.length)));
  return tokens.some((token) => blob.includes(token));
}

export function stripAgendaReportMarker(body: string) {
  return body.replace(/\[\[agenda:[0-9a-f-]{36}\]\]\s*/gi, "").trim();
}

function eventBlob(row: {
  title?: unknown;
  location_label?: unknown;
  organization_name?: unknown;
  contact_name?: unknown;
  report?: unknown;
}) {
  return [row.title, row.location_label, row.organization_name, row.contact_name].map(text).join(" ");
}

export function parseCompanyFileId(id: string) {
  const raw = String(id ?? "").trim();
  if (raw.startsWith("deal_")) return { kind: "deal" as const, id: raw.slice(5) };
  if (raw.startsWith("org_")) return { kind: "org" as const, id: raw.slice(4) };
  if (raw.startsWith("cfa_")) return { kind: "cfa" as const, id: raw.slice(4) };
  return { kind: "raw" as const, id: raw };
}

async function loadAgendaEventsWithReports(db: Db) {
  const full = await db
    .from("agenda_events")
    .select(
      "id, title, starts_at, report, organization_id, location_label, contact_name, pipeline_deal_id, organization_name",
    )
    .not("report", "is", null)
    .order("starts_at", { ascending: false })
    .limit(400);
  if (!full.error) {
    return (full.data ?? []).filter((row) => text(row.report));
  }
  const basic = await db
    .from("agenda_events")
    .select("id, title, starts_at, report, organization_id, location_label, contact_name")
    .not("report", "is", null)
    .order("starts_at", { ascending: false })
    .limit(400);
  return (basic.data ?? []).filter((row) => text(row.report));
}

export async function resolveCompanyMeetingTarget(fileId: string) {
  const db = getServiceRoleClient();
  if (!db) return null;
  const parsed = parseCompanyFileId(fileId);
  if (parsed.kind === "deal" && isUuid(parsed.id)) {
    const deal = await db
      .from("crm_pipeline_deals")
      .select("id, company_name, organization_id")
      .eq("id", parsed.id)
      .maybeSingle();
    if (!deal.data) return null;
    return {
      organizationId: isUuid(text(deal.data.organization_id)) ? text(deal.data.organization_id) : null,
      dealId: String(deal.data.id),
      companyName: text(deal.data.company_name),
    };
  }
  if (parsed.kind === "org" && isUuid(parsed.id)) {
    const org = await db.from("organizations").select("id, name").eq("id", parsed.id).maybeSingle();
    if (!org.data) return null;
    return { organizationId: String(org.data.id), dealId: null as string | null, companyName: text(org.data.name) };
  }
  if (parsed.kind === "cfa" && isUuid(parsed.id)) {
    const cfa = await db.from("cfa_companies").select("id, company_name").eq("id", parsed.id).maybeSingle();
    if (!cfa.data) return null;
    return { organizationId: null, dealId: null, companyName: text(cfa.data.company_name) };
  }
  if (!isUuid(parsed.id)) return null;
  const org = await db.from("organizations").select("id, name").eq("id", parsed.id).maybeSingle();
  if (org.data) {
    return { organizationId: String(org.data.id), dealId: null, companyName: text(org.data.name) };
  }
  const company = await db.from("companies").select("id, name").eq("id", parsed.id).maybeSingle();
  if (company.data) {
    return { organizationId: null, dealId: null, companyName: text(company.data.name) };
  }
  const deal = await db
    .from("crm_pipeline_deals")
    .select("id, company_name, organization_id")
    .eq("id", parsed.id)
    .maybeSingle();
  if (deal.data) {
    return {
      organizationId: isUuid(text(deal.data.organization_id)) ? text(deal.data.organization_id) : null,
      dealId: String(deal.data.id),
      companyName: text(deal.data.company_name),
    };
  }
  return null;
}

export async function listAgendaMeetingReports(opts: {
  organizationId?: string | null;
  dealId?: string | null;
  companyName: string;
}): Promise<AgendaMeetingReport[]> {
  const db = getServiceRoleClient();
  if (!db) return [];
  const orgId = isUuid(text(opts.organizationId)) ? text(opts.organizationId) : "";
  const dealId = isUuid(text(opts.dealId)) ? text(opts.dealId) : "";
  const companyName = text(opts.companyName);
  const rows = await loadAgendaEventsWithReports(db);
  return rows
    .filter((row) => {
      if (orgId && text(row.organization_id) === orgId) return true;
      if (dealId && text((row as { pipeline_deal_id?: string | null }).pipeline_deal_id) === dealId) return true;
      return companyName ? agendaEventMatchesCompany(eventBlob(row), companyName) : false;
    })
    .map((row) => ({
      id: `agenda-${row.id}`,
      eventId: String(row.id),
      title: text(row.title) || "Rendez-vous",
      startsAt: String(row.starts_at ?? ""),
      body: text(row.report),
    }));
}

async function actorEmail(db: Db, actorId: string) {
  const profile = await db.from("profiles").select("email").eq("id", actorId).maybeSingle();
  return text(profile.data?.email) || null;
}

async function resolveDealForEvent(
  db: Db,
  event: {
    organization_id?: string | null;
    pipeline_deal_id?: string | null;
    title?: string | null;
    location_label?: string | null;
    organization_name?: string | null;
    contact_name?: string | null;
  },
) {
  const existingDeal = text(event.pipeline_deal_id);
  if (isUuid(existingDeal)) return existingDeal;
  const orgId = text(event.organization_id);
  if (isUuid(orgId)) {
    const byOrg = await db
      .from("crm_pipeline_deals")
      .select("id, updated_at")
      .eq("organization_id", orgId)
      .neq("pipeline_type", "btoc")
      .order("updated_at", { ascending: false })
      .limit(1);
    const id = text(byOrg.data?.[0]?.id);
    if (isUuid(id)) return id;
  }
  const blob = eventBlob(event);
  if (normalizeCompanyLabel(blob).length < 4) return null;
  const deals = await db
    .from("crm_pipeline_deals")
    .select("id, company_name, updated_at, pipeline_type, stage_slug")
    .neq("pipeline_type", "btoc")
    .order("updated_at", { ascending: false })
    .limit(400);
  const matches = (deals.data ?? []).filter((row) => {
    if (text(row.stage_slug) === "echec") return false;
    return agendaEventMatchesCompany(blob, text(row.company_name));
  });
  return text(matches[0]?.id) || null;
}

function followupBody(eventId: string, title: string, startsAt: string, report: string) {
  const when = startsAt
    ? new Date(startsAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })
    : "";
  return [AGENDA_REPORT_MARKER(eventId), `Compte rendu — ${title}${when ? ` (${when})` : ""}`, report].join("\n");
}

async function upsertOrgFollowup(db: Db, orgId: string, eventId: string, body: string, email: string | null) {
  const existing = await db
    .from("org_followups")
    .select("id")
    .eq("org_id", orgId)
    .ilike("body", `%${AGENDA_REPORT_MARKER(eventId)}%`)
    .limit(1);
  const existingId = text(existing.data?.[0]?.id);
  if (existingId) {
    await db.from("org_followups").update({ body }).eq("id", existingId);
    return;
  }
  await db.from("org_followups").insert({
    org_id: orgId,
    entry_kind: "note",
    body,
    owner_email: email,
    created_by_email: email,
  });
}

async function upsertDealAction(
  db: Db,
  dealId: string,
  eventId: string,
  title: string,
  notes: string,
  email: string | null,
) {
  const existing = await db
    .from("crm_pipeline_deal_actions")
    .select("id")
    .eq("deal_id", dealId)
    .ilike("notes", `%${AGENDA_REPORT_MARKER(eventId)}%`)
    .limit(1);
  const existingId = text(existing.data?.[0]?.id);
  const row = {
    deal_id: dealId,
    action_type: "note",
    title: `Compte rendu — ${title}`.slice(0, 180),
    notes,
    created_by_email: email,
    entry_kind: "note",
    due_date: null,
  };
  if (existingId) {
    await db.from("crm_pipeline_deal_actions").update({ notes: row.notes, title: row.title }).eq("id", existingId);
    return;
  }
  const inserted = await db.from("crm_pipeline_deal_actions").insert(row);
  if (inserted.error && /entry_kind|due_date/i.test(inserted.error.message)) {
    const { entry_kind: _k, due_date: _d, ...legacy } = row;
    await db.from("crm_pipeline_deal_actions").insert(legacy);
  }
}

export async function syncAgendaReportToCompanyFiles(eventId: string, actorId: string) {
  const db = getServiceRoleClient();
  if (!db || !isUuid(eventId)) return;
  const full = await db
    .from("agenda_events")
    .select(
      "id, title, starts_at, report, organization_id, location_label, contact_name, pipeline_deal_id, organization_name",
    )
    .eq("id", eventId)
    .maybeSingle();
  const event = full.error
    ? (
        await db
          .from("agenda_events")
          .select("id, title, starts_at, report, organization_id, location_label, contact_name")
          .eq("id", eventId)
          .maybeSingle()
      ).data
    : full.data;
  if (!event) return;
  const report = text(event.report);
  if (!report) return;
  const email = await actorEmail(db, actorId);
  const orgId = isUuid(text(event.organization_id)) ? text(event.organization_id) : "";
  const dealId = await resolveDealForEvent(db, event);
  const title = text(event.title) || "Rendez-vous";
  const body = followupBody(eventId, title, String(event.starts_at ?? ""), report);
  try {
    if (orgId) await upsertOrgFollowup(db, orgId, eventId, body, email);
  } catch (error) {
    console.error("[agenda] sync org followup", error);
  }
  try {
    if (dealId) await upsertDealAction(db, dealId, eventId, title, body, email);
  } catch (error) {
    console.error("[agenda] sync deal action", error);
  }
}
