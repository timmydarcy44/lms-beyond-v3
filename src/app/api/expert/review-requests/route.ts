import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendExpertReviewRequest } from "@/lib/email/expert-review-request";
import { requireExpertWriter } from "@/lib/expert/formation-proposals";

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: NextRequest) {
  const gate = await requireExpertWriter();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const clientName = typeof body?.clientName === "string" ? body.clientName.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const clientEmail = typeof body?.clientEmail === "string" ? body.clientEmail.trim().toLowerCase().slice(0, 160) : "";
  const missionLabel = typeof body?.missionLabel === "string" ? body.missionLabel.replace(/\s+/g, " ").trim().slice(0, 160) : "";
  if (clientName.length < 2) return NextResponse.json({ error: "Indiquez le nom du client." }, { status: 400 });
  if (!isEmail(clientEmail)) return NextResponse.json({ error: "E-mail client invalide." }, { status: 400 });

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await gate.db
    .from("expert_review_requests")
    .select("id", { count: "exact", head: true })
    .eq("expert_id", gate.expertId)
    .gte("created_at", since);
  if ((recent.count ?? 0) >= 12) {
    return NextResponse.json({ error: "Limite atteinte pour aujourd’hui. Réessayez demain." }, { status: 429 });
  }

  const token = randomBytes(24).toString("hex");
  const inserted = await gate.db
    .from("expert_review_requests")
    .insert({
      expert_id: gate.expertId,
      token,
      client_name: clientName,
      client_email: clientEmail,
      mission_label: missionLabel || null,
      status: "sent",
    })
    .select("id")
    .maybeSingle();
  if (inserted.error) {
    return NextResponse.json(
      { error: /expert_review_requests|does not exist|schema cache/i.test(inserted.error.message)
        ? "Collez supabase/migrations/20261209140000_proposal_catalog_and_reviews.sql dans Supabase."
        : inserted.error.message },
      { status: 500 },
    );
  }
  const mailed = await sendExpertReviewRequest({
    to: clientEmail,
    clientName,
    expertName: gate.expertName,
    missionLabel,
    token,
  });
  if (!mailed) {
    return NextResponse.json({ error: "L’e-mail n’a pas pu partir. Réessayez." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
