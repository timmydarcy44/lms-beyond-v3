import { NextRequest, NextResponse } from "next/server";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { getNevoStripeClient } from "@/lib/stripe/nevo-client";
import { isNevoPriceIdAllowed } from "@/lib/stripe/nevo-allowed-prices";
import { nevoWebhookTableReady } from "@/lib/stripe/nevo-webhook-ready";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const priceId = typeof body.priceId === "string" ? body.priceId.trim() : "";
    const emailRaw = typeof body.email === "string" ? body.email.trim() : "";
    if (!isNevoPriceIdAllowed(priceId)) {
      return NextResponse.json({ error: "Tarif non autorisé" }, { status: 400 });
    }

    const supabase = await getServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
    }
    const eventsDb = getServiceRoleClient() ?? supabase;
    if (!(await nevoWebhookTableReady(eventsDb))) {
      return NextResponse.json({ error: "Paiement temporairement indisponible" }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const resolvedEmail = emailRaw || user?.email || "";
    if (!resolvedEmail) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    const stripe = getNevoStripeClient();
    if (!stripe) {
      return NextResponse.json({ error: "Stripe n'est pas configuré" }, { status: 503 });
    }

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "http://localhost:3001";

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: { trial_period_days: 7 },
      success_url: `${origin}/app-landing/check-email`,
      cancel_url: "https://www.nevo-app.fr/tarifs",
      allow_promotion_codes: true,
      customer_email: resolvedEmail,
      metadata: {
        user_id: user?.id || "",
        tenant: "nevo",
        email: resolvedEmail,
      },
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("[nevo/stripe/checkout] Error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la session" },
      { status: 500 },
    );
  }
}
