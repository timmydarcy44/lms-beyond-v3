import { NextResponse } from "next/server";
import { buildEdgeEmailShell } from "@/lib/emails/edge-email-shell";
import { getServiceRoleClient } from "@/lib/supabase/server";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nom = String(body.nom ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const telephone = String(body.telephone ?? "").trim();
    const message = String(body.message ?? "").trim();
    const sourcePage = String(body.sourcePage ?? "").trim() || "/particuliers";
    const buttonLabel = String(body.buttonLabel ?? "").trim();
    const referrer = String(body.referrer ?? "").trim();
    const utm_source = String(body.utm_source ?? "").trim();
    const utm_medium = String(body.utm_medium ?? "").trim();
    const utm_campaign = String(body.utm_campaign ?? "").trim();
    const utm_content = String(body.utm_content ?? "").trim();
    const utm_term = String(body.utm_term ?? "").trim();

    if (!nom || !email.includes("@")) {
      return NextResponse.json({ error: "Nom et e-mail sont requis." }, { status: 400 });
    }

    const notes = [
      "Demande de renseignements — page particuliers",
      buttonLabel ? `Bouton : ${buttonLabel}` : null,
      `Source : ${sourcePage}`,
      referrer ? `Referrer : ${referrer}` : null,
      [utm_source, utm_medium, utm_campaign, utm_content, utm_term].some(Boolean)
        ? `UTM : source=${utm_source} medium=${utm_medium} campaign=${utm_campaign} content=${utm_content} term=${utm_term}`
        : null,
      message ? `Message : ${message}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const service = getServiceRoleClient();
    if (service) {
      const { data: maxOrder } = await service
        .from("crm_pipeline_deals")
        .select("sort_order")
        .eq("pipeline_type", "btoc")
        .eq("stage_slug", "inscription")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();

      await service.from("crm_pipeline_deals").insert({
        pipeline_type: "btoc",
        stage_slug: "inscription",
        company_name: nom,
        contact_first_name: nom.split(/\s+/)[0] ?? nom,
        email,
        phone: telephone || null,
        notes,
        source: "site_particuliers",
        sort_order: (maxOrder?.sort_order ?? -1) + 1,
      });
    }

    const contactEmail = process.env.CONTACT_EMAIL?.trim() || "contact@byound.fr";
    const fromAddress = process.env.RESEND_FROM_EMAIL?.trim() || "Byound <noreply@byound.fr>";
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: contactEmail,
          reply_to: email,
          subject: `[Byound Particuliers] Demande de renseignements — ${nom}`,
          html: buildEdgeEmailShell({
            title: "Demande de renseignements particulier",
            preheader: nom,
            bodyHtml: `<p><strong>${escapeHtml(nom)}</strong></p>
<p>Email : ${escapeHtml(email)}${telephone ? `<br/>Téléphone : ${escapeHtml(telephone)}` : ""}</p>
<p>${escapeHtml(notes).replace(/\n/g, "<br/>")}</p>`,
          }),
        }),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Envoi impossible." }, { status: 500 });
  }
}
