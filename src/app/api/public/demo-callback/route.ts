import { NextResponse } from "next/server";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { publicAppUrl } from "@/lib/env";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { parisTodayKey } from "@/lib/control/staff-action-reminders";
import {
  SAAS_QUOTE_NOTIFY,
  parseQuoteInputFromUnknown,
  snapshotFromInput,
} from "@/lib/edge-site/pricing/quote-request";
import { formatEurHt } from "@/lib/edge-site/pricing/format";
import {
  demoCompanySizeLabel,
  demoInterestLabels,
  parseDemoCallbackBody,
} from "@/lib/edge-site/demo-request";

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

  const parsed = parseDemoCallbackBody({
    companyName: body.companyName ?? body.company_name,
    contactName: body.contactName ?? body.contact_name,
    email: body.email,
    phone: body.phone,
    role: body.role,
    message: body.message,
    website: body.website,
    companySize: body.companySize ?? body.company_size,
    interests: body.interests,
    quote: body.quote,
  });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: 400 },
    );
  }

  const { companyName, contactName, email, phone, role, message, companySize, interests } = parsed.data;
  const input = parseQuoteInputFromUnknown(body.quote ?? parsed.data.quote ?? null);
  const snapshot = input ? snapshotFromInput(input) : null;
  const firstName = contactName.split(/\s+/)[0] ?? contactName;
  const lastName = contactName.split(/\s+/).slice(1).join(" ");
  const sizeLabel = demoCompanySizeLabel(companySize);
  const interestLabels = demoInterestLabels(interests);

  let dealId: string | null = null;
  const service = getServiceRoleClient();
  if (service) {
    const { data: maxOrder } = await service
      .from("crm_pipeline_deals")
      .select("sort_order")
      .eq("pipeline_type", "btob")
      .eq("stage_slug", "a_appeler")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const notes = [
      "Demande de démo — rappeler pour fixer le rendez-vous.",
      role ? `Fonction : ${role}` : null,
      message ? `Message : ${message}` : null,
      snapshot
        ? `Config tarifs : ${snapshot.input.employees} collab. · ${formatEurHt(snapshot.quote.monthlyCents)} HT / mois`
        : null,
    ]
      .filter(Boolean)
      .join("\n");
    const insertRow: Record<string, unknown> = {
      pipeline_type: "btob",
      stage_slug: "a_appeler",
      company_name: companyName,
      contact_first_name: firstName,
      contact_last_name: lastName || null,
      email,
      phone,
      contact_role: role || null,
      amount_cents: snapshot?.quote.yearlyCents ?? 0,
      notes,
      source: "demo",
      next_action: "Rappeler pour fixer la démonstration",
      next_action_date: parisTodayKey(),
      sort_order: Number(maxOrder?.sort_order ?? -1) + 1,
      company_size: companySize,
      interests: interests.length ? interests : null,
    };
    let inserted = await service.from("crm_pipeline_deals").insert(insertRow).select("id").single();
    if (inserted.error && /company_size|interests|contact_role/.test(inserted.error.message)) {
      const fallback = { ...insertRow };
      delete fallback.company_size;
      delete fallback.interests;
      delete fallback.contact_role;
      inserted = await service.from("crm_pipeline_deals").insert(fallback).select("id").single();
    }
    if (!inserted.error) dealId = inserted.data?.id ? String(inserted.data.id) : null;
    else console.warn("[demo-callback] deal", inserted.error.message);
  }

  const dealUrl = dealId
    ? `${publicAppUrl()}/super/crm/pipeline-btob/${dealId}`
    : `${publicAppUrl()}/super/crm/pipeline`;

  const sent = await sendEmail({
    to: [...SAAS_QUOTE_NOTIFY],
    from: EDGE_COCKPIT_FROM,
    replyTo: email,
    skipBcc: false,
    tags: { type: "demo-callback" },
    subject: `Démo à planifier — ${companyName} · ${phone}`,
    html: buildEdgeEmailShell({
      title: "Rappel pour une démo",
      preheader: `${contactName} — ${companyName} · ${phone}`,
      bodyHtml: `<p>${escapeEdgeEmailHtml(contactName)} demande une démonstration. Rappeler pour fixer le rendez-vous.</p>
<table style="width:100%;border-collapse:collapse;">
${row("Entreprise", companyName)}
${row("Contact", contactName)}
${row("Téléphone", phone)}
${row("E-mail", email)}
${role ? row("Fonction", role) : ""}
${sizeLabel ? row("Effectif", sizeLabel) : ""}
${interestLabels.length ? row("Intérêts", interestLabels.join(" · ")) : ""}
${snapshot ? row("Collaborateurs", String(snapshot.input.employees)) : ""}
${snapshot ? row("Indication tarif", `${formatEurHt(snapshot.quote.monthlyCents)} HT / mois`) : ""}
${message ? row("Message", message) : ""}
</table>`,
      cta: { label: "Ouvrir dans Super", href: dealUrl },
    }),
  });

  if (!sent.success) {
    console.error("[demo-callback] mail", sent.error);
    return NextResponse.json({ error: "Envoi impossible pour le moment." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, dealId, messageId: sent.messageId ?? null });
}
