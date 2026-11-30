import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/resend-client";
import { getInterviewOpenedHrEmail } from "@/lib/emails/templates/interview-invite";
import { isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { publicAppUrl } from "@/lib/env";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const notified = (globalThis as typeof globalThis & { __byoundInterviewOpened?: Set<string> });
function notifiedSet() {
  if (!notified.__byoundInterviewOpened) notified.__byoundInterviewOpened = new Set();
  return notified.__byoundInterviewOpened;
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as { docId?: string; firstName?: string } | null;
  const docId = String(body?.docId ?? "").trim();
  const firstNameFallback = String(body?.firstName ?? "").trim() || "votre collaborateur";

  const notesHref = `${publicAppUrl()}/dashboard/entreprise/salaries/${encodeURIComponent(employeeId)}?tab=follow&entretien=${encodeURIComponent(docId || "session")}`;

  if (isVirtualFollowEmployeeId(employeeId)) {
    const key = `${employeeId}:${docId || "session"}`;
    if (notifiedSet().has(key)) {
      return NextResponse.json({ ok: true, demo: true, mailed_hr: false, already: true, notesHref });
    }
    notifiedSet().add(key);
    const hrEmail = String(access.viewer.email ?? "").trim();
    let mailed = false;
    if (hrEmail.includes("@")) {
      const mail = getInterviewOpenedHrEmail({ firstName: firstNameFallback, notesHref });
      const sent = await sendEmail({ to: hrEmail, subject: mail.subject, html: mail.html, skipBcc: true });
      mailed = sent.success;
    }
    return NextResponse.json({ ok: true, demo: true, mailed_hr: mailed, notesHref });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: employee } = await service
    .from("employees")
    .select("id, first_name, email")
    .eq("id", employeeId)
    .eq("company_id", access.organizationId)
    .maybeSingle();
  if (!employee) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });
  const firstName = String(employee.first_name ?? "").trim() || firstNameFallback;

  if (UUID_RE.test(docId)) {
    const { data: doc } = await service
      .from("employee_hr_documents")
      .select("id, notes")
      .eq("id", docId)
      .eq("employee_id", employeeId)
      .maybeSingle();
    if (doc) {
      let details: Record<string, unknown> = {};
      try {
        details = JSON.parse(String(doc.notes ?? "{}")) as Record<string, unknown>;
      } catch {
        details = { extra_notes: String(doc.notes ?? "") };
      }
      if (details.opened_notified_at) {
        return NextResponse.json({ ok: true, mailed_hr: false, already: true, notesHref });
      }
      details.status = "in_progress";
      details.opened_notified_at = new Date().toISOString();
      await service.from("employee_hr_documents").update({ notes: JSON.stringify(details) }).eq("id", doc.id);
    }
  }

  const hrEmail = String(access.viewer.email ?? "").trim();
  let mailed = false;
  if (hrEmail.includes("@")) {
    const mail = getInterviewOpenedHrEmail({ firstName, notesHref });
    const sent = await sendEmail({ to: hrEmail, subject: mail.subject, html: mail.html, skipBcc: true });
    mailed = sent.success;
  }

  return NextResponse.json({ ok: true, mailed_hr: mailed, notesHref });
}
