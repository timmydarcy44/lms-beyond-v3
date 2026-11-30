import { NextRequest, NextResponse } from "next/server";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { listDemoFollowItems, updateDemoFollowItem } from "@/lib/entreprise/follow-demo-store";
import {
  buildSalarieDemoMissions,
  isSalarieDemoEmail,
} from "@/lib/entreprise/nutriset-demo-data";
import { buildPsgApprenantDemoMissions } from "@/lib/entreprise/psg-demo-data";
import { resolveEmployeeIdForUser } from "@/lib/learner/resolve-employee-id";
import { createSupabaseServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MISSION_COLUMNS =
  "id, title, description, due_date, status, created_at, updated_at, employee_id, profile_id, visible_to_employee, kind, current_value, target_value, start_value, metric_label, deliverable, proof_text, proof_file_path, proof_file_name, proof_submitted_at, difficulty_text, difficulty_at";

async function fetchMissionsForUser(userId: string, email: string | null | undefined) {
  const db = getServiceRoleClient();
  if (!db) return { missions: [], error: "Service indisponible" as const };

  const employeeId = await resolveEmployeeIdForUser(db, userId, email);

  let query = db
    .from("employee_missions")
    .select(MISSION_COLUMNS)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  if (employeeId) {
    query = query.or(`profile_id.eq.${userId},employee_id.eq.${employeeId}`);
  } else {
    query = query.eq("profile_id", userId);
  }

  let { data, error } = await query;
  if (error && /visible_to_employee|kind|proof_|difficulty_|deliverable|schema cache|column/i.test(error.message)) {
    const fallback = db
      .from("employee_missions")
      .select("id, title, description, due_date, status, created_at, updated_at, employee_id, profile_id")
      .neq("status", "cancelled")
      .order("created_at", { ascending: false });
    const retry = employeeId
      ? await fallback.or(`profile_id.eq.${userId},employee_id.eq.${employeeId}`)
      : await fallback.eq("profile_id", userId);
    data = retry.data;
    error = retry.error;
  }
  if (error) return { missions: [], error: error.message };

  const missions = (data ?? [])
    .filter((row) => (row as { visible_to_employee?: boolean }).visible_to_employee !== false)
    .map(({ employee_id: _e, profile_id: _p, visible_to_employee: _v, ...rest }) => rest);
  return { missions, error: null };
}

export async function GET() {
  let authClient;
  try {
    authClient = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Configuration Supabase manquante" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();
  if (authError || !user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const result = await fetchMissionsForUser(user.id, user.email);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (isJadeDemoEmail(user.email)) {
    const imported = listDemoFollowItems().filter((row) => row.visible_to_employee !== false);
    return NextResponse.json({ missions: imported });
  }

  if (
    result.missions.length === 0 &&
    isSalarieDemoEmail(user.email)
  ) {
    const email = String(user.email ?? "").toLowerCase();
    const missions = email.includes("demoapprenant@psg.fr")
      ? buildPsgApprenantDemoMissions()
      : buildSalarieDemoMissions(email);
    return NextResponse.json({
      missions,
      demo_enriched: true,
    });
  }

  return NextResponse.json({ missions: result.missions });
}

export async function POST(request: NextRequest) {
  let authClient;
  try {
    authClient = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Configuration Supabase manquante" }, { status: 503 });
  }
  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();
  if (authError || !user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  const missionId = String(form.get("id") ?? "").trim();
  const proofText = String(form.get("proof_text") ?? "").trim() || null;
  const difficultyText = String(form.get("difficulty_text") ?? "").trim() || null;
  const file = form.get("file");
  if (!missionId) return NextResponse.json({ error: "Identifiant requis" }, { status: 400 });
  if (difficultyText) {
    const now = new Date().toISOString();
    if (isJadeDemoEmail(user.email)) {
      const updated = updateDemoFollowItem(missionId, { difficulty_text: difficultyText, difficulty_at: now });
      if (!updated) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
      return NextResponse.json({ mission: updated });
    }
    const db = getServiceRoleClient();
    if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
    const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
    let ownQuery = db.from("employee_missions").select("id").eq("id", missionId);
    if (employeeId) ownQuery = ownQuery.or(`profile_id.eq.${user.id},employee_id.eq.${employeeId}`);
    else ownQuery = ownQuery.eq("profile_id", user.id);
    const { data: owned } = await ownQuery.maybeSingle();
    if (!owned) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
    const { data, error } = await db
      .from("employee_missions")
      .update({ difficulty_text: difficultyText, difficulty_at: now, updated_at: now })
      .eq("id", missionId)
      .select(MISSION_COLUMNS)
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ mission: data });
  }
  if (!proofText && !(file instanceof File && file.size > 0)) {
    return NextResponse.json({ error: "Ajoutez un texte ou un fichier." }, { status: 400 });
  }

  const now = new Date().toISOString();
  if (isJadeDemoEmail(user.email)) {
    const updated = updateDemoFollowItem(missionId, {
      proof_text: proofText,
      proof_file_name: file instanceof File ? file.name : null,
      proof_file_path: null,
      proof_submitted_at: now,
      status: "completed",
      progress_pct: 100,
    });
    if (!updated) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
    return NextResponse.json({ mission: updated });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  let ownQuery = db.from("employee_missions").select("id, organization_id, employee_id").eq("id", missionId);
  if (employeeId) {
    ownQuery = ownQuery.or(`profile_id.eq.${user.id},employee_id.eq.${employeeId}`);
  } else {
    ownQuery = ownQuery.eq("profile_id", user.id);
  }
  const { data: owned } = await ownQuery.maybeSingle();
  if (!owned) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });

  let proofPath: string | null = null;
  let proofName: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > 8_000_000) return NextResponse.json({ error: "Fichier trop lourd (8 Mo max)." }, { status: 400 });
    const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "preuve";
    proofPath = `${owned.organization_id}/${owned.employee_id}/proofs/${missionId}/${crypto.randomUUID()}-${safe}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await db.storage.from("hr-private").upload(proofPath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
    if (uploadErr) return NextResponse.json({ error: uploadErr.message }, { status: 400 });
    proofName = file.name;
  }

  const { data, error } = await db
    .from("employee_missions")
    .update({
      proof_text: proofText,
      proof_file_path: proofPath,
      proof_file_name: proofName,
      proof_submitted_at: now,
      status: "completed",
      progress_pct: 100,
      updated_at: now,
    })
    .eq("id", missionId)
    .select(MISSION_COLUMNS)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  return NextResponse.json({ mission: data });
}

export async function PATCH(request: NextRequest) {
  let authClient;
  try {
    authClient = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Configuration Supabase manquante" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();
  if (authError || !user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  let body: { id?: string; status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const missionId = String(body.id ?? "").trim();
  const status = String(body.status ?? "").trim();
  const allowed = new Set(["pending", "in_progress", "completed"]);
  if (!missionId || !allowed.has(status)) {
    return NextResponse.json({ error: "Identifiant ou statut invalide" }, { status: 400 });
  }

  const db = getServiceRoleClient();
  if (!db) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  if (isJadeDemoEmail(user.email)) {
    const updated = updateDemoFollowItem(missionId, {
      status,
      progress_pct: status === "completed" ? 100 : status === "pending" ? 0 : 40,
    });
    if (!updated) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
    return NextResponse.json({ mission: updated });
  }

  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);

  let ownQuery = db.from("employee_missions").select("id").eq("id", missionId);
  if (employeeId) {
    ownQuery = ownQuery.or(`profile_id.eq.${user.id},employee_id.eq.${employeeId}`);
  } else {
    ownQuery = ownQuery.eq("profile_id", user.id);
  }

  const { data: owned } = await ownQuery.maybeSingle();
  if (!owned) {
    return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  }

  const { data, error } = await db
    .from("employee_missions")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", missionId)
    .select("id, title, description, due_date, status, created_at, updated_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  }

  return NextResponse.json({ mission: data });
}
