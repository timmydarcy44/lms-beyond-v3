import { NextResponse } from "next/server";

import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell } from "@/lib/emails/edge-email-shell";

const AUDIENCE = new Set(["particulier", "entreprise"]);

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const lastName = String(body?.lastName ?? "").trim();
  const firstName = String(body?.firstName ?? "").trim();
  const audience = String(body?.audience ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  const message = String(body?.message ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const companyName = String(body?.companyName ?? "").trim();

  if (!lastName) return NextResponse.json({ error: "Indiquez votre nom." }, { status: 400 });
  if (!firstName) return NextResponse.json({ error: "Indiquez votre prénom." }, { status: 400 });
  if (!AUDIENCE.has(audience)) {
    return NextResponse.json({ error: "Indiquez si vous êtes un particulier ou une entreprise." }, { status: 400 });
  }
  if (phone.replace(/\D/g, "").length < 8) {
    return NextResponse.json({ error: "Indiquez un numéro de téléphone." }, { status: 400 });
  }
  if (message.length < 8) {
    return NextResponse.json({ error: "Laissez-nous un message." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Indiquez une adresse mail valide." }, { status: 400 });
  }

  const audienceLabel = audience === "entreprise" ? "Entreprise" : "Particulier";
  const notifyTo = process.env.CONTACT_EMAIL?.trim() || "contact@byound.fr";
  const sent = await sendEmail({
    to: notifyTo,
    subject: `[Contact] ${firstName} ${lastName} · ${audienceLabel}`,
    from: EDGE_COCKPIT_FROM,
    replyTo: email || undefined,
    skipBcc: true,
    html: buildEdgeEmailShell({
      title: "Nouveau message de contact",
      preheader: `${firstName} ${lastName} — ${audienceLabel}`,
      bodyHtml: `<p><strong>${escapeHtml(firstName)} ${escapeHtml(lastName)}</strong></p>
<p>Profil : ${escapeHtml(audienceLabel)}${companyName ? `<br/>Organisation : ${escapeHtml(companyName)}` : ""}<br/>
Téléphone : ${escapeHtml(phone)}${email ? `<br/>E-mail : ${escapeHtml(email)}` : ""}</p>
<p>${escapeHtml(message).replaceAll("\n", "<br/>")}</p>`,
    }),
  });

  if (!sent.success && process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Envoi impossible pour le moment." }, { status: 502 });
  }
  if (!process.env.RESEND_API_KEY) {
    console.info("[contact]", { lastName, firstName, audience, phone, email, companyName, message });
  }

  return NextResponse.json({ ok: true });
}
