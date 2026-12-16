import { NextRequest, NextResponse } from "next/server";
import { buildEmployeeInsertRow } from "@/lib/entreprise/employees-insert";
import { deliverCollaboratorInvite } from "@/lib/entreprise/deliver-collaborator-invite";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import {
  saasAccessFromOrganisation,
  saasTrialSeatLimitApplies,
  SAAS_TRIAL_COLLABORATOR_LIMIT,
  SAAS_TRIAL_LIMIT_MESSAGE,
} from "@/lib/entreprise/saas-access";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if ("impersonationMode" in access && access.impersonationMode === "read") {
    return NextResponse.json({ error: "Lecture seule" }, { status: 403 });
  }
  if ("superAdminPreview" in access && access.superAdminPreview) {
    return NextResponse.json(
      { error: "Mode aperçu super admin — aucune organisation liée pour créer un collaborateur" },
      { status: 400 },
    );
  }
  if ("configurationRequired" in access && access.configurationRequired) {
    return NextResponse.json({ error: "Organisation non configurée", needsOnboarding: true }, { status: 400 });
  }

  const orgId = access.organizationId;
  let body: {
    first_name?: string;
    last_name?: string;
    email?: string;
    department?: string;
    job_title?: string;
    metier?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const first_name = String(body.first_name ?? "").trim();
  const last_name = String(body.last_name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const department = String(body.department ?? "").trim() || null;
  const metier = String(body.metier ?? body.job_title ?? "").trim() || null;

  if (!first_name || !last_name || !email || !email.includes("@")) {
    return NextResponse.json({ error: "Prénom, nom et email valides requis" }, { status: 400 });
  }

  const service = getServiceRoleClient();
  if (!service) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const [{ data: org }, { data: orgFeatures }] = await Promise.all([
    service
      .from("organizations")
      .select("name, saas_access, edge_offer, created_at, trial_ends_at")
      .eq("id", orgId)
      .maybeSingle(),
    service.from("organization_features").select("feature_key, is_enabled").eq("org_id", orgId),
  ]);

  const accessInput = saasAccessFromOrganisation(org as {
    saas_access?: boolean | null;
    edge_offer?: string | null;
    created_at?: string | null;
    trial_ends_at?: string | null;
  } | null, { features: orgFeatures });
  if (saasTrialSeatLimitApplies(accessInput)) {
    const { count } = await service
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("company_id", orgId);
    if ((count ?? 0) >= SAAS_TRIAL_COLLABORATOR_LIMIT) {
      return NextResponse.json({ error: SAAS_TRIAL_LIMIT_MESSAGE }, { status: 403 });
    }
  }

  const insertRow = buildEmployeeInsertRow({
    company_id: orgId,
    first_name,
    last_name,
    email,
    department,
    metier,
    job_title: metier,
  });

  let { data: employee, error: insertErr } = await service
    .from("employees")
    .insert(insertRow)
    .select("id")
    .single();

  // Colonne metier absente sur certains environnements : retomber sur job_title seul.
  if (insertErr && /metier|schema cache|column/i.test(insertErr.message) && "metier" in insertRow) {
    const { metier: _drop, ...withoutMetier } = insertRow;
    void _drop;
    ({ data: employee, error: insertErr } = await service
      .from("employees")
      .insert(withoutMetier)
      .select("id")
      .single());
  }

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 400 });
  }

  const invite = await deliverCollaboratorInvite(service, {
    email,
    firstName: first_name,
    lastName: last_name,
    companyName: String((org as { name?: string })?.name ?? "votre entreprise"),
    organizationId: orgId,
    employeeId: employee.id,
  });
  const inviteSent = invite.sent;

  return NextResponse.json({ id: employee.id, invite_sent: inviteSent });
}
