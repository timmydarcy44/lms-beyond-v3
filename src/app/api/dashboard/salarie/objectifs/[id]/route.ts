import { NextRequest, NextResponse } from "next/server";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import {
  appendDemoFollowThread,
  ensureDemoObjectifsSeed,
  listDemoFollowItems,
  listDemoFollowThread,
  updateDemoFollowItem,
} from "@/lib/entreprise/follow-demo-store";
import { notifyFollowManagers } from "@/lib/entreprise/notify-follow-managers";
import {
  buildPeriodBars,
  expectedProgressPct,
  formatFrNumber,
  monthsUntilDue,
  remainingToTarget,
} from "@/lib/entreprise/follow-objective-math";
import { resolveEmployeeIdForUser } from "@/lib/learner/resolve-employee-id";
import { publicObjectif, toObjectifRow } from "@/lib/salarie/objectifs-model";
import { createSupabaseServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function periodLabel(date = new Date()) {
  return date.toLocaleDateString("fr-FR", { month: "long" });
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  if (isJadeDemoEmail(user.email)) {
    ensureDemoObjectifsSeed();
    const raw = listDemoFollowItems().find((row) => row.id === id);
    if (raw && raw.visible_to_employee !== false) {
    const row = toObjectifRow(raw as unknown as Record<string, unknown>);
    const item = publicObjectif(row);
    const thread = listDemoFollowThread(id);
    const updates = thread
      .filter((entry) => entry.kind === "update" && entry.value != null)
      .map((entry) => ({ at: entry.created_at, value: Number(entry.value) }));
    return NextResponse.json({
      item,
      expected_pct: expectedProgressPct(row.decided_at, row.due_date),
      remaining: remainingToTarget(row.current_value, row.target_value),
      remaining_months: monthsUntilDue(row.due_date),
      remaining_label:
        row.current_value != null && row.target_value != null
          ? formatFrNumber(Math.abs(row.target_value - row.current_value), row.unit)
          : null,
      bars: buildPeriodBars({
        decidedAt: row.decided_at,
        dueDate: row.due_date,
        start: row.start_value,
        current: row.current_value,
        target: row.target_value,
        updates,
      }),
      thread,
    });
    }
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  const { data: mission } = await db.from("employee_missions").select("*").eq("id", id).maybeSingle();
  let owned = Boolean(
    mission && (mission.profile_id === user.id || (employeeId && mission.employee_id === employeeId)),
  );
  if (!owned && mission && isJadeDemoEmail(user.email) && mission.employee_id) {
    const { data: emp } = await db.from("employees").select("email, profile_id").eq("id", mission.employee_id).maybeSingle();
    owned = Boolean(emp && (emp.profile_id === user.id || isJadeDemoEmail(emp.email)));
  }
  if (!mission || mission.visible_to_employee === false || !owned) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }
  const row = toObjectifRow(mission as Record<string, unknown>);
  const { data: thread } = await db
    .from("employee_follow_thread")
    .select("id, mission_id, kind, author_role, author_label, body, value, period_label, file_name, link_url, help_type, help_status, resolved_at, resolved_by_label, created_at")
    .eq("mission_id", id)
    .order("created_at", { ascending: false })
    .limit(80);
  const updates = (thread ?? [])
    .filter((entry) => entry.kind === "update" && entry.value != null)
    .map((entry) => ({ at: String(entry.created_at), value: Number(entry.value) }));
  return NextResponse.json({
    item: publicObjectif(row),
    expected_pct: expectedProgressPct(row.decided_at, row.due_date),
    remaining: remainingToTarget(row.current_value, row.target_value),
    remaining_months: monthsUntilDue(row.due_date),
    remaining_label:
      row.current_value != null && row.target_value != null
        ? formatFrNumber(Math.abs(row.target_value - row.current_value), row.unit)
        : null,
    bars: buildPeriodBars({
      decidedAt: row.decided_at,
      dueDate: row.due_date,
      start: row.start_value,
      current: row.current_value,
      target: row.target_value,
      updates,
    }),
    thread: thread ?? [],
  });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const contentType = request.headers.get("content-type") ?? "";
  const form = contentType.includes("multipart/form-data") ? await request.formData() : null;
  const json = form ? null : ((await request.json().catch(() => null)) as Record<string, unknown> | null);
  const action = String(form?.get("action") ?? json?.action ?? "update");
  const valueRaw = form?.get("value") ?? json?.value;
  const comment = String(form?.get("comment") ?? json?.comment ?? "").trim() || null;
  const link = String(form?.get("link") ?? json?.link ?? "").trim() || null;
  const helpType = String(form?.get("help_type") ?? json?.help_type ?? "").trim() || null;
  const file = form?.get("file");

  if (isJadeDemoEmail(user.email) && listDemoFollowItems().some((row) => row.id === id)) {
    ensureDemoObjectifsSeed();
    const now = new Date().toISOString();
    if (action === "help") {
      appendDemoFollowThread(id, {
        id: crypto.randomUUID(),
        mission_id: id,
        kind: "help",
        author_role: "employee",
        author_label: "Toi",
        body: comment,
        value: null,
        period_label: null,
        file_name: null,
        link_url: null,
        help_type: helpType,
        help_status: "open",
        resolved_at: null,
        resolved_by_label: null,
        created_at: now,
      });
      return NextResponse.json({ ok: true });
    }
    const numeric = valueRaw == null || valueRaw === "" ? null : Number(valueRaw);
    updateDemoFollowItem(id, {
      current_value: numeric,
      last_update_at: now,
      last_update_value: numeric,
      last_update_period: periodLabel(),
      proof_file_name: file instanceof File ? file.name : null,
    });
    appendDemoFollowThread(id, {
      id: crypto.randomUUID(),
      mission_id: id,
      kind: "update",
      author_role: "employee",
      author_label: "Toi",
      body: comment,
      value: numeric,
      period_label: periodLabel(),
      file_name: file instanceof File ? file.name : null,
      link_url: link,
      help_type: null,
      help_status: null,
      resolved_at: null,
      resolved_by_label: null,
      created_at: now,
    });
    return NextResponse.json({ ok: true });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  const { data: mission } = await db
    .from("employee_missions")
    .select("id, organization_id, employee_id, visible_to_employee, proof_required, profile_id")
    .eq("id", id)
    .maybeSingle();
  let owned = Boolean(
    mission && (mission.profile_id === user.id || (employeeId && mission.employee_id === employeeId)),
  );
  if (!owned && mission && isJadeDemoEmail(user.email) && mission.employee_id) {
    const { data: emp } = await db.from("employees").select("email, profile_id").eq("id", mission.employee_id).maybeSingle();
    owned = Boolean(emp && (emp.profile_id === user.id || isJadeDemoEmail(emp.email)));
  }
  if (!mission || mission.visible_to_employee === false || !owned) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { data: employee } = await db
    .from("employees")
    .select("email, first_name")
    .eq("id", mission.employee_id)
    .maybeSingle();

  if (action === "help") {
    await db.from("employee_follow_thread").insert({
      organization_id: mission.organization_id,
      employee_id: mission.employee_id,
      mission_id: id,
      kind: "help",
      author_role: "employee",
      author_label: "Toi",
      body: comment,
      help_type: helpType,
      help_status: "open",
      created_by: user.id,
    });
    await notifyFollowManagers(db, {
      organizationId: mission.organization_id,
      employeeId: mission.employee_id,
      employeeEmail: employee?.email,
      employeeName: employee?.first_name,
      title: "Aide demandée sur un objectif",
      message: `${employee?.first_name ?? "Un collaborateur"} a signalé une difficulté.`,
      kind: "help",
    });
    return NextResponse.json({ ok: true });
  }

  if (mission.proof_required && !(file instanceof File && file.size > 0) && !link) {
    return NextResponse.json({ error: "Une preuve (fichier ou lien) est demandée." }, { status: 400 });
  }
  const numeric = valueRaw == null || valueRaw === "" ? null : Number(valueRaw);
  let filePath: string | null = null;
  let fileName: string | null = null;
  if (file instanceof File && file.size > 0) {
    fileName = file.name;
    filePath = `${mission.organization_id}/${mission.employee_id}/points/${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "-")}`;
    await db.storage.from("hr-private").upload(filePath, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type || "application/octet-stream",
    });
  }
  await db.from("employee_follow_thread").insert({
    organization_id: mission.organization_id,
    employee_id: mission.employee_id,
    mission_id: id,
    kind: "update",
    author_role: "employee",
    author_label: "Toi",
    body: comment,
    value: numeric,
    period_label: periodLabel(),
    file_name: fileName,
    file_path: filePath,
    link_url: link,
    created_by: user.id,
  });
  await db
    .from("employee_missions")
    .update({
      current_value: numeric,
      last_update_at: now,
      last_update_value: numeric,
      last_update_period: periodLabel(),
      updated_at: now,
    })
    .eq("id", id);
  await notifyFollowManagers(db, {
    organizationId: mission.organization_id,
    employeeId: mission.employee_id,
    employeeEmail: employee?.email,
    employeeName: employee?.first_name,
    title: action === "help" ? "Aide demandée sur un objectif" : "Point d'objectif reçu",
    message: `${employee?.first_name ?? "Un collaborateur"} a ${action === "help" ? "signalé une difficulté" : "envoyé son point"} sur un objectif.`,
    kind: action === "help" ? "help" : "update",
  });
  return NextResponse.json({ ok: true });
}
