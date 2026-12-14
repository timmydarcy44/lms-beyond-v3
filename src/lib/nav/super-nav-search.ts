import type { CommandHit } from "@/lib/nav/types";
import { getServiceRoleClient } from "@/lib/supabase/server";

function clean(value: string) {
  return value.replace(/[%_,"]/g, " ").trim().slice(0, 80);
}

function orIlike(columns: string[], like: string) {
  const value = `"${like}"`;
  return columns.map((column) => `${column}.ilike.${value}`).join(",");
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

export async function searchSuperNav(query: string): Promise<CommandHit[]> {
  const q = clean(query);
  if (q.length < 2) return [];
  const db = getServiceRoleClient();
  if (!db) return [];
  const like = `%${q}%`;
  const hits: CommandHit[] = [];

  const [orgs, fiches, cfaCompanies, deals, people, learners, experts, employees, prescripteurs, courses] =
    await Promise.all([
      rows<{ id: string; name: string | null }>(db.from("organizations").select("id, name").ilike("name", like).limit(8)),
      rows<{ id: string; name: string | null; city: string | null; organization_id?: string | null }>(
        db.from("companies").select("id, name, city, organization_id").ilike("name", like).limit(8),
      ),
      rows<{ id: string; company_name: string | null; city: string | null }>(
        db.from("cfa_companies").select("id, company_name, city").ilike("company_name", like).limit(6),
      ),
      rows<{
        id: string;
        company_name: string | null;
        organization_id: string | null;
        contact_first_name: string | null;
        contact_last_name: string | null;
        email: string | null;
        pipeline_type: string | null;
      }>(
        db
          .from("crm_pipeline_deals")
          .select("id, company_name, organization_id, contact_first_name, contact_last_name, email, pipeline_type")
          .or(orIlike(["company_name", "contact_first_name", "contact_last_name", "email"], like))
          .neq("stage_slug", "echec")
          .limit(12),
      ),
      rows<{ id: string; first_name: string | null; last_name: string | null; full_name: string | null; email: string | null }>(
        db
          .from("profiles")
          .select("id, first_name, last_name, full_name, email")
          .or(orIlike(["first_name", "last_name", "full_name", "email"], like))
          .limit(10),
      ),
      rows<{ id: string; first_name: string | null; last_name: string | null; email: string | null }>(
        db
          .from("cfa_applications")
          .select("id, first_name, last_name, email")
          .or(orIlike(["first_name", "last_name", "email"], like))
          .limit(8),
      ),
      rows<{ id: string; first_name: string | null; last_name: string | null; email: string | null }>(
        db
          .from("experts")
          .select("id, first_name, last_name, email")
          .or(orIlike(["first_name", "last_name", "email"], like))
          .limit(6),
      ),
      rows<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
        job_title: string | null;
        company_id: string | null;
      }>(
        db
          .from("employees")
          .select("id, first_name, last_name, email, job_title, company_id")
          .or(orIlike(["first_name", "last_name", "email"], like))
          .limit(8),
      ),
      rows<{ id: string; first_name: string | null; last_name: string | null; company_name: string | null; email: string | null }>(
        db
          .from("crm_pipeline_prescripteurs")
          .select("id, first_name, last_name, company_name, email")
          .or(orIlike(["first_name", "last_name", "company_name", "email"], like))
          .limit(8),
      ),
      rows<{ id: string; title: string | null }>(db.from("courses").select("id, title").ilike("title", like).limit(6)),
    ]);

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
      href: `/super/organisations/${row.id}`,
      meta: "Compte client",
    });
  }
  for (const row of cfaCompanies) {
    hits.push({
      id: `cfa-co-${row.id}`,
      group: "entreprises",
      label: row.company_name || "Entreprise d’accueil",
      href: `/super/cfa/entreprises/${row.id}`,
      meta: row.city || "Entreprise d’accueil",
    });
  }
  for (const row of deals) {
    const company = String(row.company_name ?? "").trim();
    if (company && !hits.some((hit) => hit.group === "entreprises" && hit.label.toLowerCase() === company.toLowerCase())) {
      hits.push({
        id: `deal-org-${row.id}`,
        group: "entreprises",
        label: company,
        href: row.organization_id ? `/super/organisations/${row.organization_id}` : `/super/crm/pipeline-btob/${row.id}`,
        meta: String(row.pipeline_type ?? "").toLowerCase() === "btoc" ? "Particulier · pipeline" : "Pipeline",
      });
    }
    const person = labelOf([row.contact_first_name, row.contact_last_name], "");
    if (person || row.email) {
      hits.push({
        id: `deal-p-${row.id}`,
        group: "personnes",
        label: person || String(row.email),
        href: row.organization_id ? `/super/organisations/${row.organization_id}` : `/super/crm/pipeline-btob/${row.id}`,
        meta: [company, row.email].filter(Boolean).join(" · ") || "Pipeline",
      });
    }
  }
  for (const row of prescripteurs) {
    const company = String(row.company_name ?? "").trim();
    if (company) {
      hits.push({
        id: `presc-co-${row.id}`,
        group: "entreprises",
        label: company,
        href: `/super/crm/pipeline/prescripteurs`,
        meta: "Prescripteur",
      });
    }
    const person = labelOf([row.first_name, row.last_name], "");
    if (person || row.email) {
      hits.push({
        id: `presc-${row.id}`,
        group: "personnes",
        label: person || String(row.email),
        href: `/super/crm/pipeline/prescripteurs`,
        meta: [company, row.email].filter(Boolean).join(" · ") || "Prescripteur",
      });
    }
  }
  for (const row of people) {
    hits.push({
      id: `user-${row.id}`,
      group: "personnes",
      label: String(row.full_name ?? "").trim() || labelOf([row.first_name, row.last_name], "") || row.email || "Personne",
      href: `/super/utilisateurs/${row.id}`,
      meta: row.email || "Profil",
    });
  }
  for (const row of learners) {
    hits.push({
      id: `cfa-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Apprenant",
      href: `/super/crm/cfa/apprenants/${row.id}`,
      meta: row.email || "Apprenant",
    });
  }
  for (const row of experts) {
    hits.push({
      id: `expert-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Expert",
      href: `/super/experts/${row.id}`,
      meta: row.email || "Expert",
    });
  }
  for (const row of employees) {
    const href = row.company_id ? `/super/organisations/${row.company_id}` : "";
    if (!href) continue;
    hits.push({
      id: `emp-${row.id}`,
      group: "personnes",
      label: labelOf([row.first_name, row.last_name], "") || row.email || "Collaborateur",
      href,
      meta: row.job_title || row.email || "Collaborateur",
    });
  }
  for (const row of courses) {
    hits.push({
      id: `course-${row.id}`,
      group: "formations",
      label: row.title || "Formation",
      href: `/super/lms/formations/${row.id}`,
    });
  }

  const needle = q.toLowerCase();
  const seen = new Set<string>();
  return hits
    .filter((hit) => {
      const key = `${hit.group}:${hit.href}:${hit.label.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => prefixScore(a.label, needle) - prefixScore(b.label, needle) || a.label.localeCompare(b.label, "fr"))
    .slice(0, 24);
}
