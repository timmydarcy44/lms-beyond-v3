import { NextResponse } from "next/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { loadBusinessPlan } from "@/lib/business-plan/load";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

async function canEdit(userId: string) {
  const db = getServiceRoleClient();
  if (!db) return false;
  const row = await db.from("super_admins").select("business_plan_can_edit").eq("user_id", userId).maybeSingle();
  if (row.error && /business_plan_can_edit/i.test(row.error.message)) return true;
  return row.data?.business_plan_can_edit !== false;
}

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const exerciceId = new URL(request.url).searchParams.get("exerciceId") ?? undefined;
  const board = await loadBusinessPlan(db, exerciceId);
  return NextResponse.json({ ...board, canEdit: await canEdit(auth.user.id) });
}

export async function PATCH(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  if (!(await canEdit(auth.user.id))) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const exerciceId = String(body.exerciceId ?? "");
  if (!exerciceId) return NextResponse.json({ error: "Exercice manquant" }, { status: 400 });

  if (body.kind === "hypothesis") {
    const id = String(body.id ?? "");
    const value = Number(body.value);
    if (!id || !Number.isFinite(value)) return NextResponse.json({ error: "Hypothèse invalide" }, { status: 400 });
    const updated = await db.from("bp_hypotheses").update({ value }).eq("id", id).eq("exercice_id", exerciceId);
    if (updated.error) return NextResponse.json({ error: updated.error.message }, { status: 500 });
  }

  if (body.kind === "objective") {
    const month = String(body.month ?? "").slice(0, 7);
    const activity = String(body.activity ?? "");
    const indicator = String(body.indicator ?? "");
    const value = Number(body.value);
    if (!month || !activity || !indicator || !Number.isFinite(value)) {
      return NextResponse.json({ error: "Objectif invalide" }, { status: 400 });
    }
    const upserted = await db.from("bp_objectifs_mensuels").upsert(
      {
        exercice_id: exerciceId,
        month: `${month}-01`,
        activity,
        indicator,
        value,
      },
      { onConflict: "exercice_id,month,activity,indicator" },
    );
    if (upserted.error) return NextResponse.json({ error: upserted.error.message }, { status: 500 });
  }

  if (body.kind === "charge") {
    const id = String(body.id ?? "");
    const patch: Record<string, unknown> = {};
    if (typeof body.label === "string") patch.label = body.label;
    if (typeof body.amount === "number") patch.amount = body.amount;
    if (body.status === "valide" || body.status === "estimation") patch.status = body.status;
    if (body.periodicity === "mensuelle" || body.periodicity === "annuelle" || body.periodicity === "ponctuelle") {
      patch.periodicity = body.periodicity;
    }
    if (body.month === null || typeof body.month === "string") {
      patch.month = body.month ? `${String(body.month).slice(0, 7)}-01` : null;
    }
    if (id) {
      const updated = await db.from("bp_charges").update(patch).eq("id", id).eq("exercice_id", exerciceId);
      if (updated.error) return NextResponse.json({ error: updated.error.message }, { status: 500 });
    } else {
      const inserted = await db.from("bp_charges").insert({
        exercice_id: exerciceId,
        label: String(body.label ?? "Charge"),
        category: "fixe",
        amount: Number(body.amount ?? 0),
        periodicity: String(body.periodicity ?? "mensuelle"),
        month: body.month ? `${String(body.month).slice(0, 7)}-01` : null,
        status: body.status === "estimation" ? "estimation" : "valide",
        comment: String(body.comment ?? ""),
      });
      if (inserted.error) return NextResponse.json({ error: inserted.error.message }, { status: 500 });
    }
  }

  if (body.kind === "charge-delete") {
    const id = String(body.id ?? "");
    const removed = await db.from("bp_charges").delete().eq("id", id).eq("exercice_id", exerciceId);
    if (removed.error) return NextResponse.json({ error: removed.error.message }, { status: 500 });
  }

  const board = await loadBusinessPlan(db, exerciceId);
  return NextResponse.json({ ...board, canEdit: true });
}
