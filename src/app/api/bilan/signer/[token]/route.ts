import { NextRequest, NextResponse } from "next/server";
import { hashAcceptOtp, maskEmail, newAcceptOtpCode } from "@/lib/formation-documents/accept-otp";
import { sendEmail } from "@/lib/email/resend-client";
import { canSendInterviewEmail } from "@/lib/entreprise/interview-mail-guard";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function loadByToken(token: string) {
  const service = getServiceRoleClient();
  if (!service) return { error: "Service indisponible", status: 503 as const };
  const { data } = await service
    .from("employee_hr_documents")
    .select("id, title, document_date, document_type, notes, employee_id")
    .ilike("notes", `%${token}%`)
    .limit(1)
    .maybeSingle();
  if (!data) return { error: "Lien introuvable ou expiré", status: 404 as const };
  let details: Record<string, unknown> = {};
  try {
    details = JSON.parse(String(data.notes ?? "")) as Record<string, unknown>;
  } catch {
    return { error: "Synthèse illisible", status: 400 as const };
  }
  if (String(details.signature_token ?? "") !== token) {
    return { error: "Lien introuvable ou expiré", status: 404 as const };
  }
  return { service, data, details };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!UUID_RE.test(token)) return NextResponse.json({ error: "Lien invalide" }, { status: 400 });
  const loaded = await loadByToken(token);
  if ("error" in loaded && loaded.error) {
    return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  }
  const { data, details } = loaded;
  return NextResponse.json({
    title: data.title,
    document_date: data.document_date,
    document_type: data.document_type,
    hr_feedback: String(details.hr_feedback ?? ""),
    employee_feedback: String(details.employee_feedback ?? ""),
    extra_notes: String(details.extra_notes ?? ""),
    summary: String(details.summary ?? ""),
    signed_at: details.signed_at ? String(details.signed_at) : null,
    signed_name: details.signed_name ? String(details.signed_name) : null,
    requires_otp: true,
    otp_sent_to: details.otp_sent_to ? maskEmail(String(details.otp_sent_to)) : null,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!UUID_RE.test(token)) return NextResponse.json({ error: "Lien invalide" }, { status: 400 });
  let body: { name?: string; otp_code?: string; action?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const loaded = await loadByToken(token);
  if ("error" in loaded && loaded.error) {
    return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  }
  const { service, data, details } = loaded;
  if (details.signed_at) return NextResponse.json({ ok: true, already: true });

  if (body.action === "otp") {
    const { data: employee } = await service
      .from("employees")
      .select("email, first_name")
      .eq("id", data.employee_id)
      .maybeSingle();
    const email = String(employee?.email ?? "").trim().toLowerCase();
    if (!canSendInterviewEmail(email, employee?.first_name)) {
      return NextResponse.json({ error: "Code non envoyé : adresse hors comptes de test." }, { status: 400 });
    }
    const otp = newAcceptOtpCode();
    details.otp_hash = hashAcceptOtp(otp);
    details.otp_expires_at = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    details.otp_attempts = 0;
    details.otp_sent_to = email;
    await service.from("employee_hr_documents").update({ notes: JSON.stringify(details) }).eq("id", data.id);
    await sendEmail({
      to: email,
      skipBcc: true,
      subject: `Code Byound ${otp} — signature entretien`,
      html: `<p>Votre code de signature : <strong>${otp}</strong></p><p>Il expire dans 10 minutes.</p>`,
    });
    return NextResponse.json({ ok: true, otp_sent_to: maskEmail(email) });
  }

  const name = String(body.name ?? "").trim();
  const otpCode = String(body.otp_code ?? "").replace(/\D/g, "");
  if (name.length < 2) return NextResponse.json({ error: "Indiquez votre nom" }, { status: 400 });
  if (otpCode.length !== 6) return NextResponse.json({ error: "Saisissez le code à 6 chiffres" }, { status: 400 });
  if (!details.otp_hash || !details.otp_expires_at) {
    return NextResponse.json({ error: "Demandez d'abord un code par e-mail." }, { status: 400 });
  }
  if (Date.parse(String(details.otp_expires_at)) < Date.now()) {
    return NextResponse.json({ error: "Code expiré. Demandez-en un nouveau." }, { status: 400 });
  }
  if (Number(details.otp_attempts ?? 0) >= 5) {
    return NextResponse.json({ error: "Trop de tentatives." }, { status: 423 });
  }
  if (hashAcceptOtp(otpCode) !== String(details.otp_hash)) {
    details.otp_attempts = Number(details.otp_attempts ?? 0) + 1;
    await service.from("employee_hr_documents").update({ notes: JSON.stringify(details) }).eq("id", data.id);
    return NextResponse.json({ error: "Code incorrect." }, { status: 400 });
  }

  details.signed_at = new Date().toISOString();
  details.signed_name = name;
  details.status = "done";
  details.otp_hash = null;
  details.otp_expires_at = null;
  const { error } = await service
    .from("employee_hr_documents")
    .update({ notes: JSON.stringify(details) })
    .eq("id", data.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
