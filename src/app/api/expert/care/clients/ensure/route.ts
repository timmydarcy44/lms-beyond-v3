import { NextRequest, NextResponse } from "next/server";
import { CARE_SQL_HINT, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";

export async function POST(req: NextRequest) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  const firstName = String(body?.first_name ?? "").trim();
  const lastName = String(body?.last_name ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  if (!email.includes("@")) return NextResponse.json({ error: "Adresse e-mail requise" }, { status: 400 });

  const existing = await gate.db
    .from("expert_care_clients")
    .select("id,first_name,last_name,email,phone")
    .eq("expert_id", gate.expertId)
    .ilike("email", email)
    .maybeSingle();
  if (existing.data?.id) return NextResponse.json({ client: existing.data });
  if (existing.error && missingRelation(existing.error)) {
    return NextResponse.json({ error: CARE_SQL_HINT }, { status: 500 });
  }

  const inserted = await gate.db
    .from("expert_care_clients")
    .insert({
      expert_id: gate.expertId,
      first_name: firstName || "Client",
      last_name: lastName || " ",
      email,
      phone: phone || null,
    })
    .select("id,first_name,last_name,email,phone")
    .single();
  if (inserted.error) {
    return NextResponse.json({ error: missingRelation(inserted.error) ? CARE_SQL_HINT : inserted.error.message }, { status: 500 });
  }
  return NextResponse.json({ client: inserted.data });
}
