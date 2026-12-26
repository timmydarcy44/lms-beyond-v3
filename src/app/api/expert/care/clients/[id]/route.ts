import { NextRequest, NextResponse } from "next/server";
import { CARE_SQL_HINT, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { encryptCareClientNotes } from "@/lib/care/client-notes-crypto";
import { loadClientFiche } from "@/lib/care/load-client-fiche";
import { parseClientKind } from "@/lib/care/client-fiche-model";
import { parseFollowUp } from "@/lib/expert/care-client-fields";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = (await params).id?.trim();
  if (!id) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const loaded = await loadClientFiche(gate.db, gate.expertId, id);
  if (loaded.status !== 200 || !("payload" in loaded) || !loaded.payload) {
    return NextResponse.json(
      { error: missingRelation({ message: loaded.error }) ? CARE_SQL_HINT : loaded.error },
      { status: loaded.status },
    );
  }
  return NextResponse.json(loaded.payload);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = (await params).id?.trim();
  if (!id) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const patch: Record<string, string | null> = {};
  for (const key of [
    "first_name",
    "last_name",
    "email",
    "phone",
    "address_line",
    "postal_code",
    "city",
    "follow_up",
    "child_one_first_name",
    "child_one_last_name",
    "child_two_first_name",
    "child_two_last_name",
  ] as const) {
    if (typeof body?.[key] === "string") {
      patch[key] = key === "email" ? String(body[key]).trim().toLowerCase() : String(body[key]).trim() || null;
    }
  }
  if (patch.follow_up) patch.follow_up = parseFollowUp(patch.follow_up);
  if (typeof body?.client_kind === "string") patch.client_kind = parseClientKind(body.client_kind, patch.follow_up);
  if (typeof body?.notes === "string") {
    try {
      patch.notes = encryptCareClientNotes(body.notes);
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Notes impossibles à enregistrer." }, { status: 500 });
    }
  }
  if (body?.archived === true) patch.archived_at = new Date().toISOString();
  if (body?.archived === false) patch.archived_at = null;
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Aucune modification" }, { status: 400 });
  const updated = await gate.db.from("expert_care_clients").update(patch).eq("id", id).eq("expert_id", gate.expertId).select("id").maybeSingle();
  if (updated.error) {
    const { notes: _notes, archived_at: _archived, client_kind: _kind, ...basic } = patch;
    if (Object.keys(basic).length) {
      const fallback = await gate.db.from("expert_care_clients").update(basic).eq("id", id).eq("expert_id", gate.expertId).select("id").maybeSingle();
      if (fallback.error) {
        return NextResponse.json({ error: missingRelation(fallback.error) ? CARE_SQL_HINT : fallback.error.message }, { status: 500 });
      }
    } else {
      return NextResponse.json({ error: missingRelation(updated.error) ? CARE_SQL_HINT : updated.error.message }, { status: 500 });
    }
  }
  const loaded = await loadClientFiche(gate.db, gate.expertId, id);
  if (loaded.status !== 200 || !loaded.payload) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: true, ...loaded.payload });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = (await params).id?.trim();
  if (!id) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const { error } = await gate.db.from("expert_care_clients").delete().eq("id", id).eq("expert_id", gate.expertId);
  if (error) return NextResponse.json({ error: missingRelation(error) ? CARE_SQL_HINT : error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
