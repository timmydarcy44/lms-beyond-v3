import { NextRequest, NextResponse } from "next/server";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export const dynamic = 'force-dynamic';

function getStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    return null;
  }
  try {
    const Stripe = require("stripe").default;
    return new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-10-29.clover" as any,
    });
  } catch (error) {
    console.error("[stripe] Error initializing Stripe:", error);
    return null;
  }
}

/**
 * Crée une session Stripe Checkout pour plusieurs items du panier
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
    }
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const body = await request.json();
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 20) {
      return NextResponse.json({ error: "Panier vide ou trop volumineux" }, { status: 400 });
    }

    const ids = rawItems
      .map((item: { id?: string; itemId?: string }) => String(item.id ?? item.itemId ?? "").trim())
      .filter(Boolean);
    if (!ids.length) {
      return NextResponse.json({ error: "Identifiants produit requis" }, { status: 400 });
    }

    const catalogDb = (await getServiceRoleClientOrFallback()) ?? supabase;
    const { data: catalogRows } = await catalogDb
      .from("catalog_items")
      .select("id, title, price, content_type")
      .in("id", ids);
    const byId = new Map((catalogRows ?? []).map((row) => [String((row as { id: string }).id), row]));

    const lineItems = [];
    for (const raw of rawItems) {
      const id = String(raw.id ?? raw.itemId ?? "").trim();
      const rawQty = Number(raw.quantity ?? 1);
      const quantity = Number.isInteger(rawQty) && rawQty >= 1 && rawQty <= 10 ? rawQty : 0;
      const row = byId.get(id) as { title?: string; price?: number; content_type?: string } | undefined;
      const unitAmount = Math.round(Number(row?.price ?? NaN) * 100);
      if (!row || !quantity || !Number.isFinite(unitAmount) || unitAmount < 1) {
        return NextResponse.json({ error: "Produit introuvable" }, { status: 400 });
      }
      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: String(row.title ?? "Produit"),
            description: `${String(row.content_type ?? "parcours")}: ${String(row.title ?? "")}`,
          },
          unit_amount: unitAmount,
        },
        quantity,
      });
    }

    // Vérifier que Stripe est configuré
    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe n'est pas configuré" },
        { status: 503 }
      );
    }

    // Créer la session de paiement Stripe
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${baseUrl}/dashboard/catalogue/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/dashboard/catalogue/checkout`,
      metadata: {
        user_id: user.id,
        items_count: String(ids.length),
        items: JSON.stringify(ids),
      },
    });

    const totalAmount = lineItems.reduce(
      (sum, item) => sum + item.price_data.unit_amount * item.quantity,
      0,
    ) / 100;

    await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        stripe_session_id: session.id,
        total_amount: totalAmount,
        currency: "eur",
        status: "pending",
        metadata: {
          items: ids,
        },
      });

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error("[stripe/checkout-cart] Error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la session de paiement" },
      { status: 500 }
    );
  }
}





