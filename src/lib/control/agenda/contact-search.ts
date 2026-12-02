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
    const orgIds = [...new Set((dossiers.data ?? []).map((row) => text(row.organization_id)).filter(Boolean))];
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
