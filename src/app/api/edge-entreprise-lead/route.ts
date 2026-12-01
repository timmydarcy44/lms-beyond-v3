import { NextResponse } from "next/server";
import { buildEdgeEmailShell } from "@/lib/emails/edge-email-shell";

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
    const email = String(body.email ?? "").trim();
    const entreprise = String(body.entreprise ?? "").trim();
    const taille = String(body.taille ?? "").trim();
    const besoin = String(body.besoin ?? "").trim();
    const message = String(body.message ?? "").trim();
    const intent = String(body.intent ?? "").trim();
    const sourcePage = String(body.sourcePage ?? "").trim() || "/business";
    const buttonLabel = String(body.buttonLabel ?? "").trim();
    const referrer = String(body.referrer ?? "").trim();
    const utm_source = String(body.utm_source ?? "").trim();
    const utm_medium = String(body.utm_medium ?? "").trim();
    const utm_campaign = String(body.utm_campaign ?? "").trim();
    const utm_content = String(body.utm_content ?? "").trim();
    const utm_term = String(body.utm_term ?? "").trim();

    if (!nom || !email || !entreprise || !taille || !besoin || !message) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
    }

    const contactEmail = process.env.CONTACT_EMAIL?.trim() || "contact@byound.fr";
    const fromAddress = process.env.RESEND_FROM_EMAIL?.trim() || "Byound <noreply@byound.fr>";
    const resendKey = process.env.RESEND_API_KEY;

    if (resendKey) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: contactEmail,
          reply_to: email,
          subject: `[Byound Entreprises] Demande — ${entreprise}`,
          html: buildEdgeEmailShell({
            title: "Nouvelle demande entreprise",
            preheader: `${nom} — ${entreprise}`,
            bodyHtml: `<p><strong>${escapeHtml(nom)}</strong> — ${escapeHtml(entreprise)}</p>
<p>Email : ${escapeHtml(email)}<br/>
Taille équipe : ${escapeHtml(taille)}<br/>
Besoin principal : ${escapeHtml(besoin)}</p>
<p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`,
          }),
        }),
      });

      if (!res.ok) {
        const err = await res.text();
        console.error("[edge-entreprise-lead] Resend error:", err);
        return NextResponse.json({ error: "Envoi impossible" }, { status: 502 });
      }
    } else {
      console.warn("[edge-entreprise-lead] RESEND_API_KEY missing — lead logged only");
      console.info("[edge-entreprise-lead]", { nom, email, entreprise, taille, besoin, message });
    }

    let dossierId: string | null = null;
    try {
      const { getServiceRoleClient } = await import("@/lib/supabase/server");
      const { createFormationDossier } = await import("@/lib/formation-dossier/create-dossier");
      const service = getServiceRoleClient();
      if (service) {
        const slugBase = entreprise
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40);
        const slug = `${slugBase || "entreprise"}-${Date.now().toString(36)}`;
        const { data: org } = await service
          .from("organizations")
          .insert({
            name: entreprise,
            slug,
            status: "onboarding",
            kind: "client",
          })
          .select("id")
          .single();
        if (org?.id) {
          const dossier = await createFormationDossier(service, {
            organizationId: String(org.id),
            source: "site_request",
            courseTitle: besoin,
            contactName: nom,
            contactEmail: email,
            notes: [
              `Source: page business (${sourcePage})`,
              buttonLabel ? `Bouton: ${buttonLabel}` : null,
              intent ? `Intent: ${intent}` : null,
              `Taille: ${taille}`,
              utm_source ? `utm_source=${utm_source}` : null,
              utm_medium ? `utm_medium=${utm_medium}` : null,
              utm_campaign ? `utm_campaign=${utm_campaign}` : null,
              utm_content ? `utm_content=${utm_content}` : null,
              utm_term ? `utm_term=${utm_term}` : null,
              referrer ? `Referrer: ${referrer}` : null,
              message,
            ]
              .filter(Boolean)
              .join("\n"),
          });
          dossierId = dossier.id;
        }
      }
    } catch (err) {
      console.warn(
        "[edge-entreprise-lead] dossier:",
        err instanceof Error ? err.message : err,
      );
    }

    return NextResponse.json({ success: true, dossierId });
  } catch (e) {
    console.error("[edge-entreprise-lead]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
