import { NextRequest, NextResponse } from "next/server";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { getStripeClient } from "@/lib/stripe/client";
import { isNevoPriceIdAllowed } from "@/lib/stripe/nevo-allowed-prices";
import { nevoWebhookTableReady } from "@/lib/stripe/nevo-webhook-ready";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const priceId = typeof body.priceId === "string" ? body.priceId.trim() : "";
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
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const stripe = await getStripeClient({ requireSuperAdmin: false });
    if (!stripe) {
      return NextResponse.json({ error: "Stripe n'est pas configuré" }, { status: 503 });
    }

    const origin =
      request.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/app-landing/tarifs?success=1`,
      cancel_url: `${origin}/app-landing/tarifs?canceled=1`,
      metadata: {
        user_id: user.id,
        tenant: "nevo",
      },
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("[nevo/checkout] Error:", error);
    return NextResponse.json({ error: "Erreur lors de la création de la session" }, { status: 500 });
  }
}
