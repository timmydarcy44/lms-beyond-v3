import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { parisTodayKey } from "@/lib/control/staff-action-reminders";
import { formatEurHt } from "@/lib/edge-site/pricing/format";
import { SAAS_QUOTE_NOTIFY, commitmentLabel } from "@/lib/edge-site/pricing/quote-request";
import { issueSaasQuotePdf, type SaasQuoteDraftBody } from "@/lib/edge-site/pricing/saas-quote-issue";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }
  const { id } = await params;
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as SaasQuoteDraftBody | null;
  let issued: Awaited<ReturnType<typeof issueSaasQuotePdf>>;
  try {
    issued = await issueSaasQuotePdf(service, id, new Date(), body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Génération du PDF impossible.";
    console.error("[saas-quote-issue]", message);
    return NextResponse.json({ error: "Le PDF du devis n’a pas pu être généré. Réessayez." }, { status: 502 });
  }
  if (!issued.ok) return NextResponse.json({ error: issued.error }, { status: issued.status });
  const { quote } = issued;

  const lineHtml = quote.snapshot.quote.lines
    .map((line) => {
      const amount = line.monthlyCents == null ? "Sur devis" : formatEurHt(line.monthlyCents);
      const detail = line.detail ? ` · ${escapeEdgeEmailHtml(line.detail)}` : "";
      return `<p><strong>${escapeEdgeEmailHtml(line.label)}</strong>${detail}<br/>${escapeEdgeEmailHtml(amount)} HT / mois</p>`;
    })
    .join("");

  if (quote.email.includes("@")) {
    const sent = await sendEmail({
      to: quote.email,
      from: EDGE_COCKPIT_FROM,
      replyTo: SAAS_QUOTE_NOTIFY[0],
      skipBcc: true,
      bcc: [...SAAS_QUOTE_NOTIFY],
      subject: `Votre devis Byound ${quote.quoteNumber} — ${quote.company}`,
      html: buildEdgeEmailShell({
        title: "Votre devis Byound",
        preheader: `${quote.quoteNumber} · ${formatEurHt(quote.snapshot.quote.monthlyCents)} HT / mois`,
        bodyHtml: `<p>Bonjour ${escapeEdgeEmailHtml(quote.contact)},</p>
<p>Voici le devis <strong>${escapeEdgeEmailHtml(quote.quoteNumber)}</strong> correspondant à la configuration demandée sur byound.fr. Le PDF est joint à ce message.</p>
<p><strong>${escapeEdgeEmailHtml(commitmentLabel(quote.snapshot.input.commitment))}</strong></p>
${lineHtml}
<p style="font-size:22px;font-weight:700;">${escapeEdgeEmailHtml(formatEurHt(quote.snapshot.quote.monthlyCents))} HT / mois</p>
<p>soit ${escapeEdgeEmailHtml(formatEurHt(quote.snapshot.quote.yearlyCents))} HT / an, TVA 20 % applicable.</p>
<p>Nous vous appelons pour le parcourir ensemble.</p>`,
      }),
      attachments: [{ filename: quote.filename, content: quote.pdf }],
    });
    if (!sent.success && process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: sent.error || "Envoi du devis impossible." }, { status: 502 });
    }
  }

  const tomorrow = addCalendarDaysKey(parisTodayKey(), 1);
  const updated = await service
    .from("crm_pipeline_deals")
    .update({
      stage_slug: "proposition_envoyee",
      next_action: "Appeler pour présenter le devis",
      next_action_date: tomorrow,
    })
    .eq("id", id);
  if (updated.error) {
    console.warn("[saas-quote-issue]", updated.error.message);
  }

  return NextResponse.json({
    ok: true,
    emailed: quote.email.includes("@"),
    quoteNumber: quote.quoteNumber,
  });
}
