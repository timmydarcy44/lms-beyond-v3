import { onlyUuids } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type AgendaPartySource = "compte" | "pipeline" | "prescripteur" | "apprenant" | "accueil";

export type AgendaContactHit = {
  key: string;
  source: AgendaPartySource;
  organizationId: string | null;
  organizationName: string;
  contactName: string;
  contactRole: string;
  email: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function score(hit: { contactName: string; organizationName: string; email: string }, needle: string) {
  const org = hit.organizationName.toLowerCase();
  const name = hit.contactName.toLowerCase();
  const mail = hit.email.toLowerCase();
  if (org.startsWith(needle) || name.startsWith(needle)) return 0;
  if (mail.includes(needle)) return 1;
  if (name.includes(needle)) return 2;
  if (org.includes(needle)) return 3;
  return 4;
}

export const AGENDA_PARTY_LABELS: Record<AgendaPartySource, string> = {
  compte: "Compte client",
  pipeline: "Pipeline",
  prescripteur: "Prescripteur",
  apprenant: "Apprenant",
  accueil: "Entreprise d’accueil",
};

export type AgendaOrgHit = {
  key: string;
  organizationId: string | null;
  organizationName: string;
  source: AgendaPartySource;
  dealId?: string | null;
  contactName?: string;
  contactEmail?: string;
  contactRole?: string;
};

function likeOr(columns: string[], q: string) {
  const like = `"%${q}%"`;
  return columns.map((column) => `${column}.ilike.${like}`).join(",");
}

function partyKey(hit: AgendaOrgHit) {
  const person = `${hit.contactName || ""}|${hit.contactEmail || ""}`.toLowerCase();
  if (person !== "|") return `p:${person}:${hit.organizationId || hit.dealId || hit.key}`;
  if (hit.organizationId) return `org:${hit.organizationId}`;
  if (hit.dealId) return `deal:${hit.dealId}`;
  return hit.key;
}

function pipelineLabel(pipelineType: unknown, stage: unknown): AgendaPartySource {
  if (text(stage) === "echec") return "pipeline";
  const kind = text(pipelineType).toLowerCase();
  if (kind.includes("prescrip")) return "prescripteur";
  return "pipeline";
}

export async function searchAgendaOrganizations(query: string): Promise<AgendaOrgHit[]> {
  const q = query.replace(/[%_,"]/g, " ").trim();
  if (q.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const like = `%${q}%`;
  const hits: AgendaOrgHit[] = [];

  const [orgs, companies, cfaCompanies, deals, prescripteurs, interlocutors, learners, employees] = await Promise.all([
    db.from("organizations").select("id, name").ilike("name", like).limit(12),
    db.from("companies").select("id, name, organization_id").ilike("name", like).limit(12),
    db.from("cfa_companies").select("id, company_name, organization_id").ilike("company_name", like).limit(8),
    db
      .from("crm_pipeline_deals")
      .select("id, company_name, organization_id, pipeline_type, stage_slug, contact_first_name, contact_last_name, email, contact_role")
      .or(likeOr(["company_name", "contact_first_name", "contact_last_name", "email"], q))
      .limit(24),
    db
      .from("crm_pipeline_prescripteurs")
      .select("id, first_name, last_name, company_name, email")
      .or(likeOr(["company_name", "first_name", "last_name", "email"], q))
      .limit(12),
    db
      .from("crm_pipeline_prescripteur_interlocutors")
      .select("id, prescripteur_id, first_name, last_name, email")
      .or(likeOr(["first_name", "last_name", "email"], q))
      .limit(12),
    db
      .from("cfa_applications")
      .select("id, first_name, last_name, email, specialization")
      .or(likeOr(["first_name", "last_name", "email"], q))
      .limit(12),
    db
      .from("employees")
      .select("id, first_name, last_name, email, job_title, company_id")
      .or(likeOr(["first_name", "last_name", "email"], q))
      .limit(12),
  ]);

  for (const row of orgs.data ?? []) {
    hits.push({
      key: `org-${row.id}`,
      organizationId: String(row.id),
      organizationName: text(row.name) || "Organisation",
      source: "compte",
      dealId: null,
    });
  }
  if (!companies.error) {
    for (const row of companies.data ?? []) {
      hits.push({
        key: `co-${row.id}`,
        organizationId: text(row.organization_id) || String(row.id),
        organizationName: text(row.name) || "Compte client",
        source: "compte",
        dealId: null,
      });
    }
  }
  if (!cfaCompanies.error) {
    for (const row of cfaCompanies.data ?? []) {
      hits.push({
        key: `cfa-${row.id}`,
        organizationId: text(row.organization_id) || null,
        organizationName: text(row.company_name) || "Entreprise d’accueil",
        source: "accueil",
        dealId: null,
      });
    }
  }
  if (!deals.error) {
    for (const row of deals.data ?? []) {
      if (text(row.stage_slug) === "echec") continue;
      const name = text(row.company_name) || (text(row.pipeline_type) === "btoc" ? "Particulier" : "Pipeline");
      const contactName = `${text(row.contact_first_name)} ${text(row.contact_last_name)}`.trim();
      const partyKind = pipelineLabel(row.pipeline_type, row.stage_slug);
      hits.push({
        key: `deal-${row.id}`,
        organizationId: row.organization_id ? String(row.organization_id) : null,
        organizationName: name,
        source: partyKind,
        dealId: String(row.id),
        contactName: contactName || undefined,
        contactEmail: text(row.email).toLowerCase() || undefined,
        contactRole: text(row.contact_role) || undefined,
      });
    }
  }
  if (!prescripteurs.error) {
    for (const row of prescripteurs.data ?? []) {
      const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
      hits.push({
        key: `presc-${row.id}`,
        organizationId: null,
        organizationName: text(row.company_name) || "Prescripteur",
        source: "prescripteur",
        contactName: contactName || undefined,
        contactEmail: text(row.email).toLowerCase() || undefined,
      });
    }
  }
  if (!interlocutors.error && (interlocutors.data ?? []).length) {
    const prescIds = onlyUuids((interlocutors.data ?? []).map((row) => text(row.prescripteur_id)));
    const names = new Map<string, string>();
    if (prescIds.length) {
      const parent = await db.from("crm_pipeline_prescripteurs").select("id, company_name").in("id", prescIds);
      for (const row of parent.data ?? []) names.set(String(row.id), text(row.company_name));
    }
    for (const row of interlocutors.data ?? []) {
      const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
      hits.push({
        key: `int-${row.id}`,
        organizationId: null,
        organizationName: names.get(text(row.prescripteur_id)) || "Prescripteur",
        source: "prescripteur",
        contactName: contactName || undefined,
        contactEmail: text(row.email).toLowerCase() || undefined,
      });
    }
  }
  if (!learners.error) {
    for (const row of learners.data ?? []) {
      const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
      hits.push({
        key: `learner-${row.id}`,
        organizationId: null,
        organizationName: "Byound School",
        source: "apprenant",
        contactName: contactName || undefined,
        contactEmail: text(row.email).toLowerCase() || undefined,
        contactRole: text(row.specialization) || "Apprenant",
      });
    }
  }
  if (!employees.error && (employees.data ?? []).length) {
    const orgIds = onlyUuids((employees.data ?? []).map((row) => text(row.company_id)));
    const names = new Map<string, string>();
    if (orgIds.length) {
      const orgRows = await db.from("organizations").select("id, name").in("id", orgIds);
      for (const org of orgRows.data ?? []) names.set(String(org.id), text(org.name));
    }
    for (const row of employees.data ?? []) {
      const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
      hits.push({
        key: `emp-${row.id}`,
        organizationId: text(row.company_id) || null,
        organizationName: names.get(text(row.company_id)) || "Compte client",
        source: "compte",
        contactName: contactName || undefined,
        contactEmail: text(row.email).toLowerCase() || undefined,
        contactRole: text(row.job_title) || undefined,
      });
    }
  }

  const unique = new Map<string, AgendaOrgHit>();
  for (const hit of hits) {
    const id = partyKey(hit);
    const previous = unique.get(id);
    if (!previous || (previous.source === "pipeline" && hit.source === "compte")) unique.set(id, hit);
  }
  const needle = q.toLowerCase();
  return [...unique.values()]
    .sort((a, b) => {
      const left = score(
        { contactName: a.contactName || "", organizationName: a.organizationName, email: a.contactEmail || "" },
        needle,
      );
      const right = score(
        { contactName: b.contactName || "", organizationName: b.organizationName, email: b.contactEmail || "" },
        needle,
      );
      return left - right || a.organizationName.localeCompare(b.organizationName, "fr");
    })
    .slice(0, 20);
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
    const [dossiers, employees] = await Promise.all([
      db.from("formation_dossiers").select("id, organization_id, contact_name, contact_email").eq("organization_id", orgId).limit(20),
      db.from("employees").select("id, first_name, last_name, email, job_title").eq("company_id", orgId).limit(20),
    ]);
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
    if (!employees.error) {
      for (const row of employees.data ?? []) {
        const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
        const email = text(row.email).toLowerCase();
        if (!contactName && !email) continue;
        hits.push({
          key: `emp-${row.id}`,
          source: "compte",
          organizationId: orgId,
          organizationName: company,
          contactName,
          contactRole: text(row.job_title),
          email,
        });
      }
    }
  } else if (company.length >= 2) {
    const like = `%${company}%`;
    const prescripteurs = await db
      .from("crm_pipeline_prescripteurs")
      .select("id, first_name, last_name, company_name, email")
      .ilike("company_name", like)
      .limit(12);
    if (!prescripteurs.error) {
      for (const row of prescripteurs.data ?? []) {
        const contactName = `${text(row.first_name)} ${text(row.last_name)}`.trim();
        const email = text(row.email).toLowerCase();
        if (!contactName && !email) continue;
        hits.push({
          key: `presc-${row.id}`,
          source: "prescripteur",
          organizationId: null,
          organizationName: text(row.company_name) || company,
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
  const orgs = await searchAgendaOrganizations(query);
  return orgs
    .filter((hit) => hit.contactName || hit.contactEmail)
    .map((hit) => ({
      key: hit.key,
      source: hit.source,
      organizationId: hit.organizationId,
      organizationName: hit.organizationName,
      contactName: hit.contactName || "",
      contactRole: hit.contactRole || "",
      email: hit.contactEmail || "",
    }));
}
