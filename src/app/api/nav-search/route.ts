import { NextRequest, NextResponse } from "next/server";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getRequestAuthUser } from "@/lib/auth/request-user";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { searchSuperNav } from "@/lib/nav/super-nav-search";
import type { CommandHit } from "@/lib/nav/types";
import { getServiceRoleClient } from "@/lib/supabase/server";

async function canSearchSuper(request: NextRequest) {
  if (await isSuperAdmin()) return true;
  const user = await getRequestAuthUser(request);
  if (!user) return false;
  if (isSuperAdminEmailAllowlisted(user.email)) return true;
  const db = getServiceRoleClient();
  if (!db) return false;
  const row = await db.from("super_admins").select("user_id").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  return Boolean(row.data);
}

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const space = request.nextUrl.searchParams.get("space") || "";
  const q = (request.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) return NextResponse.json({ hits: [] });

  if (space === "super") {
    if (!(await canSearchSuper(request))) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }
    const hits = await searchSuperNav(q);
    return NextResponse.json({ hits });
  }

  if (space !== "entreprise") return NextResponse.json({ error: "SPACE_UNSUPPORTED" }, { status: 400 });

  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });

  const orgId = access.organizationId;
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const hits: CommandHit[] = [];

  const [salaries, offres, formations, docs, invoices] = await Promise.all([
    db
      .from("employees")
      .select("id, first_name, last_name, job_title")
      .eq("company_id", orgId)
      .or(`first_name.ilike.${like},last_name.ilike.${like},email.ilike.${like}`)
      .limit(8),
    db.from("job_offers").select("id, title, city").eq("school_id", orgId).ilike("title", like).limit(8),
    db
      .from("training_courses")
      .select("id, title, source")
      .eq("organization_id", orgId)
      .ilike("title", like)
      .limit(8),
    db
      .from("formation_dossiers")
      .select("id, course_title")
      .eq("organization_id", orgId)
      .ilike("course_title", like)
      .limit(8),
    db
      .from("org_billing_documents")
      .select("id, number, doc_type")
      .eq("org_id", orgId)
      .ilike("number", like)
      .limit(8),
  ]);

  for (const row of salaries.data ?? []) {
    const name = `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || "Collaborateur";
    hits.push({
      id: `emp-${row.id}`,
      group: "salaries",
      label: name,
      href: `/dashboard/entreprise/salaries/${row.id}`,
      meta: row.job_title ? String(row.job_title) : undefined,
    });
  }
  for (const row of offres.data ?? []) {
    hits.push({
      id: `job-${row.id}`,
      group: "offres",
      label: String(row.title || "Offre"),
      href: `/dashboard/entreprise/offres/${row.id}`,
      meta: row.city ? String(row.city) : undefined,
    });
  }
  for (const row of formations.data ?? []) {
    const surmesure = String(row.source) === "surmesure";
    hits.push({
      id: `course-${row.id}`,
      group: "formations",
      label: String(row.title || "Formation"),
      href: surmesure
        ? `/dashboard/entreprise/formations/propositions/${row.id}`
        : "/dashboard/entreprise/formations/gerer",
    });
  }
  for (const row of docs.data ?? []) {
    hits.push({
      id: `dos-${row.id}`,
      group: "documents",
      label: String(row.course_title || "Dossier"),
      href: "/dashboard/entreprise/formations/documents",
      meta: "Dossier",
    });
  }
  for (const row of invoices.data ?? []) {
    hits.push({
      id: `inv-${row.id}`,
      group: "documents",
      label: String(row.number || "Document"),
      href: "/dashboard/entreprise/formations/documents",
      meta: String(row.doc_type || "facture"),
    });
  }

  return NextResponse.json({ hits });
}
