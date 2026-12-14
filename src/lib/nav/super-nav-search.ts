import type { CommandHit } from "@/lib/nav/types";
import { getServiceRoleClient } from "@/lib/supabase/server";

function clean(value: string) {
  return value.replace(/[%_,"]/g, " ").trim().slice(0, 80);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function labelOf(parts: Array<string | null | undefined>, fallback: string) {
  return parts.map((part) => String(part ?? "").trim()).filter(Boolean).join(" ") || fallback;
}

function prefixScore(label: string, needle: string) {
  const value = label.toLowerCase();
  if (value.startsWith(needle)) return 0;
  if (value.includes(` ${needle}`)) return 1;
  return 2;
}

async function rows<T>(query: PromiseLike<{ data: T[] | null; error: { message?: string } | null }>): Promise<T[]> {
  const result = await query;
  if (result.error) return [];
  return result.data ?? [];
}

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

async function searchByColumns<T extends { id?: string }>(
  db: Db,
  table: string,
  columns: string[],
  select: string,
  q: string,
  limit: number,
): Promise<T[]> {
  const like = `%${q}%`;
  const lists = await Promise.all(
    columns.map((column) => rows<T>(db.from(table).select(select).ilike(column, like).limit(limit))),
  );
  const unique = new Map<string, T>();
  for (const list of lists) {
    for (const row of list) {
      const id = text((row as { id?: string }).id);
      if (id) unique.set(id, row);
    }
  }
  return [...unique.values()];
}

async function companyHrefByOrg(db: Db, orgIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const ids = orgIds.filter(Boolean);
  if (!ids.length) return map;
  const sources = await rows<{ source_id: string; company_id: string }>(
    db.from("company_sources").select("source_id, company_id").eq("source_type", "organization").in("source_id", ids),
  );
  for (const row of sources) {
    if (row.company_id) map.set(String(row.source_id), `/super/entreprises/${row.company_id}`);
  }
  const remaining = ids.filter((id) => !map.has(id));
  if (remaining.length) {
    const companies = await rows<{ id: string; organization_id: string | null }>(
      db.from("companies").select("id, organization_id").in("organization_id", remaining),
    );
    for (const row of companies) {
      if (row.organization_id && row.id) map.set(String(row.organization_id), `/super/entreprises/${row.id}`);
    }
  }
  for (const id of ids) {
    if (!map.has(id)) map.set(id, `/super/entreprises/org_${id}`);
  }
  return map;
}

export async function searchSuperNav(query: string): Promise<CommandHit[]> {
  const q = clean(query);
  if (q.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const hits: CommandHit[] = [];

  const [orgs, fiches, cfaCompanies, deals, people, learners, experts, employees, tutors, prescripteurs] =
    await Promise.all([
      searchByColumns<{ id: string; name: string | null }>(db, "organizations", ["name"], "id, name", q, 8),
      searchByColumns<{ id: string; name: string | null; city: string | null; organization_id?: string | null }>(
        db,
        "companies",
        ["name"],
        "id, name, city, organization_id",
        q,
        8,
      ),
      searchByColumns<{ id: string; company_name: string | null; city: string | null }>(
        db,
        "cfa_companies",
        ["company_name"],
        "id, company_name, city",
        q,
        6,
      ),
      searchByColumns<{
        id: string;
        company_name: string | null;
        organization_id: string | null;
        company_id: string | null;
        contact_first_name: string | null;
        contact_last_name: string | null;
        email: string | null;
        pipeline_type: string | null;
      }>(
        db,
        "crm_pipeline_deals",
        ["company_name", "contact_first_name", "contact_last_name", "email"],
        "id, company_name, organization_id, company_id, contact_first_name, contact_last_name, email, pipeline_type",
        q,
        12,
      ),
      searchByColumns<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        full_name: string | null;
        email: string | null;
        company_id: string | null;
        role: string | null;
        role_type: string | null;
      }>(
        db,
        "profiles",
        ["first_name", "last_name", "full_name", "email"],
        "id, first_name, last_name, full_name, email, company_id, role, role_type",
        q,
        10,
      ),
      searchByColumns<{ id: string; first_name: string | null; last_name: string | null; email: string | null; profile_id: string | null }>(
        db,
        "cfa_applications",
        ["first_name", "last_name", "email"],
        "id, first_name, last_name, email, profile_id",
        q,
        10,
      ),
      searchByColumns<{ id: string; first_name: string | null; last_name: string | null; email: string | null }>(
        db,
        "experts",
        ["first_name", "last_name", "email"],
        "id, first_name, last_name, email",
        q,
        6,
      ),
      searchByColumns<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
        job_title: string | null;
        company_id: string | null;
      }>(
        db,
        "employees",
        ["first_name", "last_name", "email"],
        "id, first_name, last_name, email, job_title, company_id",
        q,
        8,
      ),
      searchByColumns<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
        company_id: string | null;
      }>(db, "company_tutors", ["first_name", "last_name", "email"], "id, first_name, last_name, email, company_id", q, 6),
      searchByColumns<{ id: string; first_name: string | null; last_name: string | null; company_name: string | null; email: string | null }>(
        db,
        "crm_pipeline_prescripteurs",
        ["first_name", "last_name", "company_name", "email"],
        "id, first_name, last_name, company_name, email",
        q,
        8,
      ),
    ]);

  const orgIds = [
    ...orgs.map((row) => String(row.id)),
    ...fiches.map((row) => text(row.organization_id)).filter(Boolean),
    ...deals.map((row) => text(row.organization_id)).filter(Boolean),
    ...people.map((row) => text(row.company_id)).filter(Boolean),
    ...employees.map((row) => text(row.company_id)).filter(Boolean),
  ];
  const orgHrefs = await companyHrefByOrg(db, orgIds);

  const orgSeen = new Set<string>();
  for (const row of fiches) {
    orgSeen.add(`company:${row.id}`);
    if (row.organization_id) orgSeen.add(`org:${row.organization_id}`);
    hits.push({
      id: `company-${row.id}`,
      group: "entreprises",
      label: row.name || "Entreprise",
      href: `/super/entreprises/${row.id}`,
      meta: row.city || "Fiche entreprise",
    });
  }
  for (const row of orgs) {
    if (orgSeen.has(`org:${row.id}`)) continue;
    hits.push({
      id: `org-${row.id}`,
      group: "entreprises",
      label: row.name || "Entreprise",
      href: orgHrefs.get(String(row.id)) || `/super/entreprises/org_${row.id}`,
      meta: "Fiche client",
    });
  }
  for (const row of cfaCompanies) {
    hits.push({
      id: `cfa-co-${row.id}`,
      group: "entreprises",
      label: row.company_name || "Entreprise d’accueil",
      href: `/super/cfa/entreprises/${row.id}`,
      meta: row.city || "Fiche entreprise d’accueil",
    });
  }
  for (const row of deals) {
    const company = text(row.company_name);
    const orgId = text(row.organization_id);
    const href = row.company_id
      ? `/super/entreprises/${row.company_id}`
      : orgId
        ? orgHrefs.get(orgId) || `/super/entreprises/org_${orgId}`
        : `/super/entreprises/deal_${row.id}`;
    if (company && !hits.some((hit) => hit.group === "entreprises" && hit.label.toLowerCase() === company.toLowerCase())) {
      hits.push({
        id: `deal-org-${row.id}`,
        group: "entreprises",
        label: company,
        href,
        meta: text(row.pipeline_type).toLowerCase() === "btoc" ? "Particulier · pipeline" : "Fiche pipeline",
      });
    }
    const person = labelOf([row.contact_first_name, row.contact_last_name], "");
    if (person || row.email) {
      hits.push({
        id: `deal-p-${row.id}`,
        group: "personnes",
        label: person || String(row.email),
        href,
        meta: [company, row.email].filter(Boolean).join(" · ") || "Contact pipeline",
      });
    }
  }

  for (const row of learners) {
    hits.push({
      id: `cfa-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Apprenant",
      href: `/super/crm/cfa/apprenants/${row.id}`,
      meta: row.email || "Fiche apprenant",
    });
  }
  const learnerEmails = new Set(learners.map((row) => text(row.email).toLowerCase()).filter(Boolean));
  const learnerProfiles = new Set(learners.map((row) => text(row.profile_id)).filter(Boolean));

  for (const row of tutors) {
    hits.push({
      id: `tutor-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Tuteur",
      href: `/super/crm/cfa/tuteurs/${row.id}`,
      meta: row.email || "Fiche tuteur",
    });
  }
  for (const row of experts) {
    hits.push({
      id: `expert-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Expert",
      href: `/super/experts/${row.id}`,
      meta: row.email || "Fiche expert",
    });
  }
  for (const row of employees) {
    const orgId = text(row.company_id);
    const href = orgId ? orgHrefs.get(orgId) || `/super/entreprises/org_${orgId}` : "";
    if (!href) continue;
    hits.push({
      id: `emp-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Collaborateur",
      href,
      meta: row.job_title || row.email || "Fiche entreprise",
    });
  }
  for (const row of people) {
    const email = text(row.email).toLowerCase();
    if (email && learnerEmails.has(email)) continue;
    if (learnerProfiles.has(String(row.id))) continue;
    const orgId = text(row.company_id);
    const href = orgId
      ? orgHrefs.get(orgId) || `/super/entreprises/org_${orgId}`
      : `/super/utilisateurs/${row.id}`;
    hits.push({
      id: `user-${row.id}`,
      group: "personnes",
      label: text(row.full_name) || labelOf([row.first_name, row.last_name], "") || row.email || "Personne",
      href,
      meta: orgId ? row.email || "Fiche client" : row.email || "Fiche client",
    });
  }
  for (const row of prescripteurs) {
    const company = text(row.company_name);
    const href = `/super/crm/pipeline/prescripteurs?p=${encodeURIComponent(row.id)}`;
    if (company) {
      hits.push({
        id: `presc-co-${row.id}`,
        group: "entreprises",
        label: company,
        href,
        meta: "Fiche prescripteur",
      });
    }
    const person = labelOf([row.first_name, row.last_name], "");
    if (person || row.email) {
      hits.push({
        id: `presc-${row.id}`,
        group: "personnes",
        label: person || String(row.email),
        href,
        meta: [company, row.email].filter(Boolean).join(" · ") || "Fiche prescripteur",
      });
    }
  }

  const needle = q.toLowerCase();
  const seen = new Set<string>();
  return hits
    .filter((hit) => {
      const key = `${hit.group}:${hit.href}:${hit.label.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return Boolean(hit.href);
    })
    .sort((a, b) => prefixScore(a.label, needle) - prefixScore(b.label, needle) || a.label.localeCompare(b.label, "fr"))
    .slice(0, 24);
}
