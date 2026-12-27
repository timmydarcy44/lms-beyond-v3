import { NextRequest, NextResponse } from "next/server";
import { CARE_SQL_HINT, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { loadClientFiche } from "@/lib/care/load-client-fiche";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const clientId = (await params).id?.trim();
  if (!clientId) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const sourceId = String(body?.sourceId ?? "").trim();
  const startsAt = String(body?.startsAt ?? "").trim();
  if (!sourceId || !startsAt) return NextResponse.json({ error: "Rendez-vous requis" }, { status: 400 });

  const existing = await gate.db
    .from("expert_care_session_reports")
    .select("id,no_show")
    .eq("expert_id", gate.expertId)
    .eq("source_id", sourceId)
    .maybeSingle();
  if (existing.error && missingRelation(existing.error)) {
    return NextResponse.json({ error: CARE_SQL_HINT }, { status: 500 });
  }

  const report = typeof body?.report === "string" ? body.report : undefined;
  const noShow = body?.noShow === true ? true : body?.noShow === false ? false : undefined;
  const row = {
    expert_id: gate.expertId,
    client_id: clientId,
    source_id: sourceId,
    starts_at: startsAt,
    ...(report !== undefined ? { report } : {}),
    ...(noShow !== undefined ? { no_show: noShow } : {}),
    updated_at: new Date().toISOString(),
  };

  const saved = existing.data?.id
    ? await gate.db.from("expert_care_session_reports").update(row).eq("id", existing.data.id)
    : await gate.db.from("expert_care_session_reports").upsert(row, { onConflict: "expert_id,source_id" });
  if (saved.error) {
    return NextResponse.json({ error: missingRelation(saved.error) ? CARE_SQL_HINT : saved.error.message }, { status: 500 });
  }

  if (noShow === true && existing.data?.no_show !== true) {
    const current = await gate.db.from("expert_care_clients").select("no_show_count").eq("id", clientId).eq("expert_id", gate.expertId).maybeSingle();
    const next = Math.max(0, Number(current.data?.no_show_count) || 0) + 1;
    await gate.db.from("expert_care_clients").update({ no_show_count: next }).eq("id", clientId).eq("expert_id", gate.expertId);
  }

  const loaded = await loadClientFiche(gate.db, gate.expertId, clientId);
  if (loaded.status !== 200 || !loaded.payload) return NextResponse.json({ ok: true });
  return NextResponse.json({ ok: true, ...loaded.payload });
}
