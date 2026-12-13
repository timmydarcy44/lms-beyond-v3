import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { parisTodayKey } from "@/lib/control/staff-action-reminders";
import { formatEurHt } from "@/lib/edge-site/pricing/format";
import {
  SAAS_QUOTE_NOTIFY,
  commitmentLabel,
  parseQuoteSnapshotFromNotes,
} from "@/lib/edge-site/pricing/quote-request";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }
  const { id } = await params;
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: deal, error } = await service
    .from("crm_pipeline_deals")
    .select("id, company_name, contact_first_name, contact_last_name, email, notes, stage_slug")
    .eq("id", id)
    .maybeSingle();
  if (error || !deal?.id) return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });

  const snapshot = parseQuoteSnapshotFromNotes(deal.notes ? String(deal.notes) : "");
  if (!snapshot) {
    return NextResponse.json({ error: "Configuration tarifaire absente sur cette fiche." }, { status: 400 });
  }

  const contactEmail = String(deal.email ?? "").trim().toLowerCase();
  const company = String(deal.company_name ?? "Entreprise");
  const contact = [deal.contact_first_name, deal.contact_last_name].filter(Boolean).join(" ").trim() || company;
  const lineHtml = snapshot.quote.lines
    .map((line) => {
      const amount = line.monthlyCents == null ? "Sur devis" : formatEurHt(line.monthlyCents);
      const detail = line.detail ? ` · ${escapeEdgeEmailHtml(line.detail)}` : "";
      return `<p><strong>${escapeEdgeEmailHtml(line.label)}</strong>${detail}<br/>${escapeEdgeEmailHtml(amount)} HT / mois</p>`;
    })
    .join("");

  if (contactEmail.includes("@")) {
    const sent = await sendEmail({
      to: contactEmail,
      from: EDGE_COCKPIT_FROM,
      replyTo: SAAS_QUOTE_NOTIFY[0],
      skipBcc: true,
      bcc: [...SAAS_QUOTE_NOTIFY],
      subject: `Votre devis Byound — ${company}`,
      html: buildEdgeEmailShell({
        title: "Votre devis Byound",
        preheader: `${formatEurHt(snapshot.quote.monthlyCents)} HT / mois`,
        bodyHtml: `<p>Bonjour ${escapeEdgeEmailHtml(contact)},</p>
<p>Voici le devis correspondant à la configuration demandée sur byound.fr.</p>
<p><strong>${escapeEdgeEmailHtml(commitmentLabel(snapshot.input.commitment))}</strong></p>
${lineHtml}
<p style="font-size:22px;font-weight:700;">${escapeEdgeEmailHtml(formatEurHt(snapshot.quote.monthlyCents))} HT / mois</p>
<p>soit ${escapeEdgeEmailHtml(formatEurHt(snapshot.quote.yearlyCents))} HT / an.</p>
<p>Nous vous appelons pour le parcourir ensemble.</p>`,
      }),
    });
    if (!sent.success && process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: sent.error || "Envoi du devis impossible." }, { status: 502 });
    }
  }

  const tomorrow = addCalendarDaysKey(parisTodayKey(), 1);
  const patch = {
    stage_slug: "proposition_envoyee",
    next_action: "Appeler pour présenter le devis",
    next_action_date: tomorrow,
  };
  const updated = await service.from("crm_pipeline_deals").update(patch).eq("id", id);
  if (updated.error) {
    console.warn("[saas-quote-issue]", updated.error.message);
  }

  return NextResponse.json({ ok: true, emailed: contactEmail.includes("@") });
}
