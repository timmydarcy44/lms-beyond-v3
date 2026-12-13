import { NextResponse } from "next/server";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { publicAppUrl } from "@/lib/env";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { parisTodayKey } from "@/lib/control/staff-action-reminders";
import { formatEurHt } from "@/lib/edge-site/pricing/format";
import {
  SAAS_QUOTE_NOTIFY,
  SAAS_QUOTE_SOURCE,
  commitmentLabel,
  encodeQuoteNotes,
  parseQuoteInputFromUnknown,
  quotedProductsFromSnapshot,
  snapshotFromInput,
} from "@/lib/edge-site/pricing/quote-request";

export const dynamic = "force-dynamic";

const rateLimitStore = new Map<string, { count: number; ts: number }>();
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 5;

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function limited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || now - entry.ts > RATE_WINDOW_MS) {
    rateLimitStore.set(ip, { count: 1, ts: now });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:6px 0;font-size:13px;color:#8A8A8A;width:170px;vertical-align:top;">${escapeEdgeEmailHtml(label)}</td>
    <td style="padding:6px 0;font-size:15px;color:#111111;">${escapeEdgeEmailHtml(value)}</td>
  </tr>`;
}

export async function POST(request: Request) {
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez dans quelques minutes." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  if (String(body.website ?? "").trim()) return NextResponse.json({ ok: true });

  const companyName = String(body.companyName ?? body.company_name ?? "").trim();
  const contactName = String(body.contactName ?? body.contact_name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  if (!companyName) return NextResponse.json({ error: "Indiquez le nom de l’entreprise." }, { status: 400 });
  if (!contactName) return NextResponse.json({ error: "Indiquez un contact." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Indiquez un e-mail professionnel valide." }, { status: 400 });
  }
  if (phone.replace(/\D/g, "").length < 8) {
    return NextResponse.json({ error: "Indiquez un numéro de téléphone." }, { status: 400 });
  }

  const input = parseQuoteInputFromUnknown(body.quote ?? body);
  if (!input) return NextResponse.json({ error: "Configuration tarifaire invalide." }, { status: 400 });
  const snapshot = snapshotFromInput(input);
  const notes = encodeQuoteNotes(snapshot, { companyName, contactName, email, phone });
  const firstName = contactName.split(/\s+/)[0] ?? contactName;
  const lastName = contactName.split(/\s+/).slice(1).join(" ");

  let dealId: string | null = null;
  const service = getServiceRoleClient();
  if (service) {
    const { data: maxOrder } = await service
      .from("crm_pipeline_deals")
      .select("sort_order")
      .eq("pipeline_type", "btob")
      .eq("stage_slug", "proposition_a_faire")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const insertRow: Record<string, unknown> = {
      pipeline_type: "btob",
      stage_slug: "proposition_a_faire",
      company_name: companyName,
      contact_first_name: firstName,
      contact_last_name: lastName || null,
      email,
      phone,
      amount_cents: snapshot.quote.yearlyCents,
      notes,
      source: SAAS_QUOTE_SOURCE,
      next_action: "Créer le devis SaaS et prévoir un appel",
      next_action_date: parisTodayKey(),
      quoted_products: quotedProductsFromSnapshot(snapshot),
      sort_order: Number(maxOrder?.sort_order ?? -1) + 1,
    };
    let inserted = await service.from("crm_pipeline_deals").insert(insertRow).select("id").single();
    if (inserted.error && /quoted_products|next_action|schema cache|column/i.test(inserted.error.message)) {
      const fallback = { ...insertRow };
      delete fallback.quoted_products;
      inserted = await service.from("crm_pipeline_deals").insert(fallback).select("id").single();
    }
    if (!inserted.error) dealId = inserted.data?.id ? String(inserted.data.id) : null;
    else console.warn("[saas-quote-request] deal", inserted.error.message);
  }

  const superUrl = `${publicAppUrl()}/super${dealId ? `?saas=${dealId}` : ""}`;
  const dealUrl = dealId ? `${publicAppUrl()}/super/crm/pipeline-btob/${dealId}` : superUrl;
  const lineRows = snapshot.quote.lines
    .map((line) =>
      row(
        line.label,
        line.monthlyCents == null
          ? "Sur devis"
          : `${formatEurHt(line.monthlyCents)}${line.detail ? ` · ${line.detail}` : ""}`,
      ),
    )
    .join("");

  const sent = await sendEmail({
    to: [...SAAS_QUOTE_NOTIFY],
    from: EDGE_COCKPIT_FROM,
    replyTo: email,
    skipBcc: true,
    subject: `Devis SaaS à créer — ${companyName} · ${formatEurHt(snapshot.quote.monthlyCents)} HT / mois`,
    html: buildEdgeEmailShell({
      title: "Demande de devis SaaS",
      preheader: `${companyName} — créer le devis et prévoir un appel`,
      bodyHtml: `<p>${escapeEdgeEmailHtml(contactName)} demande un devis depuis /tarifs.</p>
<table style="width:100%;border-collapse:collapse;">
${row("Entreprise", companyName)}
${row("Contact", `${contactName} · ${email} · ${phone}`)}
${row("Formule", commitmentLabel(snapshot.input.commitment))}
${row("Collaborateurs", String(snapshot.input.employees))}
${lineRows}
${row("Total", `${formatEurHt(snapshot.quote.monthlyCents)} HT / mois · ${formatEurHt(snapshot.quote.yearlyCents)} HT / an`)}
</table>`,
      cta: { label: "Ouvrir dans Super", href: dealUrl },
    }),
  });

  if (!sent.success && process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Envoi impossible pour le moment." }, { status: 502 });
  }
  if (!process.env.RESEND_API_KEY) {
    console.info("[saas-quote-request]", { companyName, email, dealId, monthlyCents: snapshot.quote.monthlyCents });
  }

  return NextResponse.json({ ok: true, dealId });
}
