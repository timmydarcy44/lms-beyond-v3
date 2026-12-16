import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import { TITRE_LABELS, type PositionnementTitre } from "@/lib/cfa/positionnement-questions";

function missingTable(message: string | undefined) {
  return /cfa_positionnement_attempts|schema cache|does not exist/i.test(message ?? "");
}

export async function GET(_: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const found = await db
    .from("cfa_positionnement_attempts")
    .select("id, status, questions, answers, titre, completed_at")
    .eq("access_token", token)
    .maybeSingle();
  if (found.error && missingTable(found.error.message)) {
    return NextResponse.json({ error: "Lien indisponible" }, { status: 404 });
  }
  if (!found.data) return NextResponse.json({ error: "Lien invalide" }, { status: 404 });
  const row = found.data as {
    status: string;
    questions: AssessmentQuestion[];
    answers: Record<string, unknown>;
    titre: PositionnementTitre;
  };
  const { stripCorrectAnswers } = await import("@/lib/cfa/positionnement-exam");
  const title =
    TITRE_LABELS[row.titre] ??
    (typeof row.titre === "string" && row.titre.trim() ? row.titre : "Positionnement");
  return NextResponse.json({
    kind: "positionnement",
    title,
    status: row.status,
    questions: stripCorrectAnswers(row.questions ?? []),
    answers: row.answers ?? {},
  });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as {
    answers?: Record<string, unknown>;
    complete?: boolean;
  };
  const found = await db
    .from("cfa_positionnement_attempts")
    .select("id, status")
    .eq("access_token", token)
    .maybeSingle();
  if (!found.data) return NextResponse.json({ error: "Lien invalide" }, { status: 404 });
  const complete = Boolean(body.complete);
  const patch: Record<string, unknown> = {
    answers: body.answers ?? {},
    status: complete ? "completed" : "in_progress",
  };
  if (complete) patch.completed_at = new Date().toISOString();
  const updated = await db.from("cfa_positionnement_attempts").update(patch).eq("id", (found.data as { id: string }).id);
  if (updated.error) return NextResponse.json({ error: updated.error.message }, { status: 500 });
  return NextResponse.json({ ok: true, status: patch.status });
}
