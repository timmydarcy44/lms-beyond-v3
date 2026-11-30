import { NextRequest, NextResponse } from "next/server";
import { looksLikeTestAccount } from "@/lib/control/test-account";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/resend-client";

export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const { data: employee } = await service
    .from("employees")
    .select("id, first_name, email, company_id")
    .eq("id", employeeId)
    .eq("company_id", access.organizationId)
    .maybeSingle();
  if (!employee) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });

  const last = await service
    .from("employee_follow_reminders")
    .select("sent_at")
    .eq("employee_id", employeeId)
    .eq("kind", "diagnostic")
    .order("sent_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const lastAt = last.data?.sent_at ? new Date(String(last.data.sent_at)).getTime() : 0;
  if (lastAt && Date.now() - lastAt < 3 * 24 * 60 * 60 * 1000) {
    return NextResponse.json({ error: "Une relance a déjà été envoyée il y a moins de 3 jours." }, { status: 429 });
  }

  const email = String(employee.email ?? "").trim().toLowerCase();
  const allowMail = looksLikeTestAccount({ email, name: String(employee.first_name ?? "") });
  if (allowMail && email) {
    await sendEmail({
      to: email,
      subject: "Rappel : votre diagnostic de compétences",
      html: `<p>Bonjour,</p><p>Votre diagnostic de compétences est en attente. Merci de le compléter depuis votre espace.</p>`,
      skipBcc: true,
    });
  }

  await service.from("employee_follow_reminders").insert({
    employee_id: employeeId,
    kind: "diagnostic",
    created_by: access.userId,
  });
  await service.from("employee_follow_events").insert({
    organization_id: access.organizationId,
    employee_id: employeeId,
    kind: "diagnostic",
    title: "Relance diagnostic envoyée",
    description: "Pas encore commencé.",
    occurred_at: new Date().toISOString().slice(0, 10),
    author_label: "automatique",
    created_by: access.userId,
  });

  return NextResponse.json({ ok: true, mailed: allowMail });
}
