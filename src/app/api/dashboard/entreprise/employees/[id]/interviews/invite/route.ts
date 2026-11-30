import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/resend-client";
import {
  getInterviewInviteEmployeeEmail,
  getInterviewInviteHrEmail,
} from "@/lib/emails/templates/interview-invite";
import { isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { canSendInterviewEmail } from "@/lib/entreprise/interview-mail-guard";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function dateLabel(value: string | null | undefined) {
  if (!value) return "Date à confirmer";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as {
    docId?: string;
    title?: string;
    document_date?: string;
    time?: string;
    location?: string;
    participants?: string;
    message?: string;
  } | null;
  if (!body) return NextResponse.json({ error: "Corps invalide" }, { status: 400 });

  if (isVirtualFollowEmployeeId(employeeId)) {
    return NextResponse.json({
      ok: true,
      mailed_employee: false,
      mailed_hr: false,
      demo: true,
    });
  }
  if (!UUID_RE.test(employeeId)) {
    return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: employee } = await service
    .from("employees")
    .select("id, email, first_name, last_name, company_id")
    .eq("id", employeeId)
    .eq("company_id", access.organizationId)
    .maybeSingle();
  if (!employee) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });

  let title = String(body.title ?? "Entretien").trim();
  let documentDate = String(body.document_date ?? "").trim();
  let time = String(body.time ?? "").trim();
  let location = String(body.location ?? "").trim();
  let participants = String(body.participants ?? "").trim();
  let message = String(body.message ?? "").trim();

  const docId = String(body.docId ?? "");
  if (UUID_RE.test(docId)) {
    const { data: doc } = await service
      .from("employee_hr_documents")
      .select("title, document_date, notes")
      .eq("id", docId)
      .eq("employee_id", employeeId)
      .maybeSingle();
    if (doc) {
      title = String(doc.title ?? title);
      documentDate = String(doc.document_date ?? documentDate);
      try {
        const notes = JSON.parse(String(doc.notes ?? "{}")) as Record<string, unknown>;
        time = String(notes.time ?? time);
        location = String(notes.location ?? location);
        participants = String(notes.participants ?? participants);
        message = String(notes.employee_message ?? message);
      } catch {
        /* notes libres */
      }
    }
  }

  const { data: org } = await service.from("organizations").select("name").eq("id", access.organizationId).maybeSingle();
  const companyName = String(org?.name ?? "votre entreprise");
  const employeeName = [employee.first_name, employee.last_name].filter(Boolean).join(" ") || "le collaborateur";
  const facts = {
    title,
    dateLabel: dateLabel(documentDate),
    time: time || null,
    location: location || null,
    participants: participants || null,
    message: message || null,
  };

  const employeeEmail = String(employee.email ?? "").trim();
  const hrEmail = String(access.viewer.email ?? "").trim();
  let mailedEmployee = false;
  let mailedHr = false;

  if (canSendInterviewEmail(employeeEmail, employee.first_name)) {
    const mail = getInterviewInviteEmployeeEmail({
      firstName: employee.first_name,
      companyName,
      ...facts,
    });
    const sent = await sendEmail({ to: employeeEmail, subject: mail.subject, html: mail.html, skipBcc: true });
    mailedEmployee = sent.success;
  }
  if (canSendInterviewEmail(hrEmail, access.viewer.prenom)) {
    const mail = getInterviewInviteHrEmail({
      hrName: access.viewer.prenom,
      employeeName,
      ...facts,
    });
    const sent = await sendEmail({ to: hrEmail, subject: mail.subject, html: mail.html, skipBcc: true });
    mailedHr = sent.success;
  }

  await service.from("employee_follow_events").insert({
    organization_id: access.organizationId,
    employee_id: employeeId,
    kind: "interview",
    title: `Entretien planifié · ${title}`,
    description: [facts.dateLabel, facts.time, facts.location].filter(Boolean).join(" · "),
    occurred_at: new Date().toISOString().slice(0, 10),
    author_label: "par le manager",
    created_by: access.userId,
  });

  return NextResponse.json({
    ok: true,
    mailed_employee: mailedEmployee,
    mailed_hr: mailedHr,
  });
}
