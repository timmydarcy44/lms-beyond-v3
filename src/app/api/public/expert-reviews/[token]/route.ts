import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!/^[a-f0-9]{32,64}$/i.test(token)) {
    return NextResponse.json({ error: "Lien invalide." }, { status: 400 });
  }
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const rating = Number(body?.rating);
  const comment = typeof body?.body === "string" ? body.body.replace(/\s+/g, " ").trim().slice(0, 1200) : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Notez de 1 à 5." }, { status: 400 });
  }
  if (comment.length < 8) return NextResponse.json({ error: "Ajoutez un court commentaire." }, { status: 400 });

  const { data: reqRow, error } = await db
    .from("expert_review_requests")
    .select("id,expert_id,client_name,mission_label,status")
    .eq("token", token)
    .maybeSingle();
  if (error || !reqRow) return NextResponse.json({ error: "Lien invalide ou expiré." }, { status: 404 });
  if (reqRow.status === "completed") return NextResponse.json({ error: "Avis déjà envoyé." }, { status: 409 });

  const inserted = await db.from("expert_reviews").insert({
    expert_id: reqRow.expert_id,
    client_name: reqRow.client_name,
    rating,
    body: comment,
    mission_label: reqRow.mission_label,
    published: false,
  });
  if (inserted.error) {
    return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  }
  await db
    .from("expert_review_requests")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", reqRow.id);
  return NextResponse.json({ ok: true });
}
