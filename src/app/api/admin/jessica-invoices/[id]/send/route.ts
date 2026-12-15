import { NextRequest, NextResponse } from "next/server";
import { sendJessicaInvoiceEmail } from "@/lib/jessica-contentin/jessica-invoice-email";
import type { JessicaStoredInvoice } from "@/lib/jessica-contentin/jessica-invoice-shared";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireJessicaStudio } from "@/lib/auth/require-jessica-studio";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const _sa = await requireJessicaStudio();
  if (!_sa.ok) return _sa.response;
  const user = _sa.user;

  const { id } = await ctx.params;
  const supabase = getServiceRoleClient();
  if (!supabase) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const overrideEmail = body?.email ? String(body.email).trim() : null;
  const subject = body?.subject != null ? String(body.subject) : undefined;
  const bodyText =
    body?.body_text != null
      ? String(body.body_text)
      : body?.bodyText != null
        ? String(body.bodyText)
        : undefined;

  const { data: invoice, error } = await supabase
    .from("jessica_invoices")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !invoice) {
    return NextResponse.json({ error: error?.message ?? "Facture introuvable" }, { status: 404 });
  }

  const recipient = overrideEmail || invoice.client_email?.trim();
  if (!recipient) {
    return NextResponse.json(
      { error: "Ce client n'a pas d'adresse email — ajoutez-en une ou choisissez un autre client." },
      { status: 400 },
    );
  }

  const includeRpps =
    body?.include_rpps === true || body?.includeRpps === true
      ? true
      : body?.include_rpps === false || body?.includeRpps === false
        ? false
        : (invoice as JessicaStoredInvoice).include_rpps === true;

  const result = await sendJessicaInvoiceEmail(
    { ...(invoice as JessicaStoredInvoice), include_rpps: includeRpps },
    {
      recipientEmail: recipient,
      subject,
      bodyText,
    },
  );
  if (!result.success) {
    return NextResponse.json({ error: result.error ?? "Envoi impossible" }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    messageId: result.messageId,
    sentTo: recipient,
  });
}
