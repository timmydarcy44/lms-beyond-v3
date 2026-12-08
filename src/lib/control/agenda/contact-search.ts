import { onlyUuids } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type AgendaContactHit = {
  key: string;
  source: "compte" | "pipeline";
  organizationId: string | null;
  organizationName: string;
  contactName: string;
  contactRole: string;
  email: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function score(hit: AgendaContactHit, needle: string) {
  const blob = `${hit.contactName} ${hit.organizationName} ${hit.email}`.toLowerCase();
  if (blob.startsWith(needle)) return 0;
  if (hit.email.toLowerCase().includes(needle)) return 1;
  if (hit.contactName.toLowerCase().includes(needle)) return 2;
  return 3;
}

export type AgendaOrgHit = {
  key: string;
  organizationId: string | null;
  organizationName: string;
  source: "compte" | "pipeline";
  dealId?: string | null;
};

export async function searchAgendaOrganizations(query: string): Promise<AgendaOrgHit[]> {
  const q = query.replace(/[%_,]/g, " ").trim();
  if (q.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const like = `%${q}%`;
  const hits: AgendaOrgHit[] = [];
  const orgs = await db.from("organizations").select("id, name").ilike("name", like).limit(10);
  for (const row of orgs.data ?? []) {
      hits.push({
        key: `org-${row.id}`,
        organizationId: String(row.id),
        organizationName: text(row.name) || "Organisation",
        source: "compte",
        dealId: null,
      });
  }
  const companies = await db.from("companies").select("id, name, organization_id").ilike("name", like).limit(10);
  if (!companies.error) {
    for (const row of companies.data ?? []) {
      const organizationId = text(row.organization_id) || String(row.id);
      hits.push({
        key: `co-${row.id}`,
        organizationId,
        organizationName: text(row.name) || "Compte client",
        source: "compte",
        dealId: null,
      });
    }
  }
  const deals = await db
    .from("crm_pipeline_deals")
    .select("id, company_name, organization_id, pipeline_type, stage_slug")
    .ilike("company_name", like)
    .limit(20);
  if (!deals.error) {
    for (const row of deals.data ?? []) {
      if (text(row.pipeline_type) === "btoc") continue;
      if (text(row.stage_slug) === "echec") continue;
      const name = text(row.company_name);
      if (!name) continue;
      hits.push({
        key: row.organization_id ? `org-${row.organization_id}` : `deal-${row.id}`,
        organizationId: row.organization_id ? String(row.organization_id) : null,
        organizationName: name,
        source: "pipeline",
        dealId: String(row.id),
      });
    }
  }
  const unique = new Map<string, AgendaOrgHit>();
  for (const hit of hits) {
    const id = hit.organizationId
      ? `org:${hit.organizationId}`
      : `deal:${hit.dealId ?? hit.organizationName.toLowerCase()}`;
    if (!unique.has(id)) unique.set(id, hit);
  }
  const needle = q.toLowerCase();
  return [...unique.values()]
    .sort((a, b) => {
      const left = a.organizationName.toLowerCase().startsWith(needle) ? 0 : 1;
      const right = b.organizationName.toLowerCase().startsWith(needle) ? 0 : 1;
      return left - right || a.organizationName.localeCompare(b.organizationName, "fr");
    })
    .slice(0, 10);
}

export async function listAgendaOrgContacts(opts: { organizationId?: string | null; organizationName?: string }): Promise<AgendaContactHit[]> {
  const orgId = text(opts.organizationId);
  const company = text(opts.organizationName);
  if (!orgId && company.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const hits: AgendaContactHit[] = [];

  let dealQuery = db
    .from("crm_pipeline_deals")
    .select("id, company_name, contact_first_name, contact_last_name, email, contact_role, organization_id, pipeline_type, stage_slug")
    .limit(30);
  if (orgId) dealQuery = dealQuery.eq("organization_id", orgId);
  else dealQuery = dealQuery.ilike("company_name", company);
  const deals = await dealQuery;
  if (!deals.error) {
    for (const row of deals.data ?? []) {
      if (text(row.pipeline_type) === "btoc") continue;
      const contactName = `${text(row.contact_first_name)} ${text(row.contact_last_name)}`.trim();
      const email = text(row.email).toLowerCase();
      if (!contactName && !email) continue;
      hits.push({
        key: `deal-${row.id}`,
        source: "pipeline",
        organizationId: row.organization_id ? String(row.organization_id) : orgId || null,
        organizationName: text(row.company_name) || company,
        contactName,
        contactRole: text(row.contact_role),
        email,
      });
    }
  }

  if (orgId) {
    const dossiers = await db
      .from("formation_dossiers")
      .select("id, organization_id, contact_name, contact_email")
      .eq("organization_id", orgId)
      .limit(20);
    if (!dossiers.error) {
      for (const row of dossiers.data ?? []) {
        const contactName = text(row.contact_name);
        const email = text(row.contact_email).toLowerCase();
        if (!contactName && !email) continue;
        hits.push({
          key: `dossier-${row.id}`,
          source: "compte",
          organizationId: orgId,
          organizationName: company,
          contactName,
          contactRole: "",
          email,
        });
      }
    }
  }

  const unique = new Map<string, AgendaContactHit>();
  for (const hit of hits) {
    const id = `${hit.email}|${hit.contactName}`.toLowerCase();
    if (!unique.has(id)) unique.set(id, hit);
  }
  return [...unique.values()].sort((a, b) => a.contactName.localeCompare(b.contactName, "fr"));
}

export async function searchAgendaContacts(query: string): Promise<AgendaContactHit[]> {
  const q = query.replace(/[%_,]/g, " ").trim();
  if (q.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const like = `%${q}%`;
  const hits: AgendaContactHit[] = [];

  const orgs = await db.from("organizations").select("id, name").ilike("name", like).limit(8);
  for (const row of orgs.data ?? []) {
    hits.push({
      key: `org-${row.id}`,
      source: "compte",
      organizationId: String(row.id),
      organizationName: text(row.name) || "Organisation",
      contactName: "",
      contactRole: "",
      email: "",
    });
  }

  const deals = await db
    .from("crm_pipeline_deals")
    .select("id, company_name, contact_first_name, contact_last_name, email, contact_role, organization_id, pipeline_type, stage_slug")
    .or(`company_name.ilike.${like},contact_first_name.ilike.${like},contact_last_name.ilike.${like},email.ilike.${like}`)
    .limit(20);
  if (!deals.error) {
    for (const row of deals.data ?? []) {
      if (text(row.pipeline_type) === "btoc") continue;
      if (text(row.stage_slug) === "echec") continue;
      const contactName = `${text(row.contact_first_name)} ${text(row.contact_last_name)}`.trim();
      hits.push({
        key: `deal-${row.id}`,
        source: "pipeline",
        organizationId: row.organization_id ? String(row.organization_id) : null,
        organizationName: text(row.company_name) || "Pipeline",
        contactName,
        contactRole: text(row.contact_role),
        email: text(row.email).toLowerCase(),
      });
    }
  }

  const dossiers = await db
    .from("formation_dossiers")
    .select("id, organization_id, contact_name, contact_email, course_title")
    .or(`contact_name.ilike.${like},contact_email.ilike.${like}`)
    .limit(12);
  if (!dossiers.error) {
    const orgIds = onlyUuids((dossiers.data ?? []).map((row) => text(row.organization_id)));
    const names = new Map<string, string>();
    if (orgIds.length) {
      const orgRows = await db.from("organizations").select("id, name").in("id", orgIds);
      for (const org of orgRows.data ?? []) names.set(String(org.id), text(org.name));
    }
    for (const row of dossiers.data ?? []) {
      hits.push({
        key: `dossier-${row.id}`,
        source: "compte",
        organizationId: row.organization_id ? String(row.organization_id) : null,
        organizationName: names.get(text(row.organization_id)) || text(row.course_title) || "Compte client",
        contactName: text(row.contact_name),
        contactRole: "",
        email: text(row.contact_email).toLowerCase(),
      });
    }
  }

  const needle = q.toLowerCase();
  const unique = new Map<string, AgendaContactHit>();
  for (const hit of hits) {
    const id = `${hit.email}|${hit.organizationName}|${hit.contactName}`.toLowerCase();
    if (!unique.has(id)) unique.set(id, hit);
  }
  return [...unique.values()]
    .sort((a, b) => score(a, needle) - score(b, needle) || a.organizationName.localeCompare(b.organizationName, "fr"))
    .slice(0, 12);
}
