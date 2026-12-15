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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
    const rawQty = Number(body.quantity ?? 1);
    const quantity = Number.isInteger(rawQty) && rawQty >= 1 && rawQty <= 10 ? rawQty : 0;
    if (!itemId || !quantity) {
      return NextResponse.json(
        { error: "Identifiant produit et quantité (1–10) requis" },
        { status: 400 }
      );
    }

    // Récupérer l'utilisateur
    const supabase = await getServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
    }
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Non authentifié" },
        { status: 401 }
      );
    }

    const catalogDb = (await getServiceRoleClientOrFallback()) ?? supabase;
    const { data: catalogItem } = await catalogDb
      .from("catalog_items")
      .select("id, title, price, content_type")
      .eq("id", itemId)
      .maybeSingle();
    const unitAmount = Math.round(Number(catalogItem?.price ?? NaN) * 100);
    if (!catalogItem || !Number.isFinite(unitAmount) || unitAmount < 1) {
      return NextResponse.json({ error: "Produit introuvable" }, { status: 400 });
    }
    const itemTitle = String(catalogItem.title ?? "Produit");
    const itemType = String(catalogItem.content_type ?? "parcours");

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe n'est pas configuré" },
        { status: 503 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: itemTitle,
              description: `${itemType}: ${itemTitle}`,
            },
            unit_amount: unitAmount,
          },
          quantity,
        },
      ],
      mode: "payment",
      success_url: `${baseUrl}/dashboard/catalogue/${itemType}/${itemId}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/dashboard/catalogue/${itemType}/${itemId}`,
      metadata: {
        itemId,
        itemType,
        userId: user.id,
      },
    });

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error("[stripe/create-checkout-session] Error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la session de paiement" },
      { status: 500 }
    );
  }
}





