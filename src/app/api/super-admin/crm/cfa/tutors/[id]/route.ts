import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { loadTutorFile } from "@/lib/cfa/load-tutor-file";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const { id } = await params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const file = await loadTutorFile(db, id);
  if (!file) return NextResponse.json({ error: "Tuteur introuvable" }, { status: 404 });
  return NextResponse.json(file);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Session requise" }, { status: 401 });
  const { id } = await params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if ("firstName" in body) patch.first_name = String(body.firstName ?? "").trim();
  if ("lastName" in body) patch.last_name = String(body.lastName ?? "").trim();
  if ("phone" in body) patch.phone = String(body.phone ?? "").trim() || null;
  if ("jobTitle" in body) patch.job_title = String(body.jobTitle ?? "").trim() || null;
  if ("availability" in body) patch.availability = String(body.availability ?? "").trim() || null;
  if ("preferredChannel" in body) patch.preferred_channel = String(body.preferredChannel ?? "").trim() || null;
  if ("qualificationLevel" in body) patch.qualification_level = String(body.qualificationLevel ?? "").trim() || null;
  if ("experienceYears" in body) {
    const n = Number(body.experienceYears);
    patch.experience_years = Number.isFinite(n) ? n : null;
  }
  if (body.conditionsVerified === true) patch.conditions_verified_at = new Date().toISOString();
  if (body.conditionsVerified === false) patch.conditions_verified_at = null;
  if (body.trainingCompleted === true) patch.tutor_training_completed_at = new Date().toISOString();
  if (body.trainingCompleted === false) patch.tutor_training_completed_at = null;
  if (Object.keys(patch).length) {
    const updated = await db.from("company_tutors").update(patch).eq("id", id).select("user_id, phone").maybeSingle();
    if (updated.error) return NextResponse.json({ error: updated.error.message }, { status: 400 });
    const userId = String((updated.data as { user_id?: string | null } | null)?.user_id ?? "");
    if (userId && "phone" in patch) {
      await db.from("profiles").update({ phone: patch.phone, telephone: patch.phone }).eq("id", userId);
    }
  }
  const file = await loadTutorFile(db, id);
  return NextResponse.json(file);
}
