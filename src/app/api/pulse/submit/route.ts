import { NextResponse } from "next/server";
import { requireSalariePulseContext, pulseTeamId } from "@/lib/pulse/access";
import { encryptPulseHistory } from "@/lib/pulse/crypto";
import { isPulseScore } from "@/lib/pulse/questions";
import { pulseWindowState } from "@/lib/pulse/week";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await requireSalariePulseContext();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  if (ctx.preview) return NextResponse.json({ error: "PREVIEW_READONLY" }, { status: 403 });
  if (!ctx.settings?.enabled || !ctx.settings.cse_confirmed) {
    return NextResponse.json({ error: "INACTIVE" }, { status: 403 });
  }
  const window = pulseWindowState();
  if (!window.open) return NextResponse.json({ error: "WINDOW_CLOSED" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const mood = Number(body?.mood);
  const energy = Number(body?.energy);
  const workload = Number(body?.workload);
  const support = Number(body?.support);
  const recognition = Number(body?.recognition);
  if (![mood, energy, workload, support, recognition].every(isPulseScore)) {
    return NextResponse.json({ error: "INVALID" }, { status: 400 });
  }
  const rotatingKey = typeof body?.rotatingKey === "string" ? body.rotatingKey : null;
  const rotatingValue = body?.rotatingValue == null ? null : Number(body.rotatingValue);
  if (rotatingValue != null && !isPulseScore(rotatingValue)) {
    return NextResponse.json({ error: "INVALID" }, { status: 400 });
  }
  const note = typeof body?.note === "string" ? body.note.slice(0, 2000) : "";
  const teamId = pulseTeamId(ctx.orgId, ctx.department);

  const userDb = await getServerClient();
  if (!userDb) return NextResponse.json({ error: "NO_DB" }, { status: 500 });

  const { error } = await userDb.rpc("submit_pulse", {
    p_org_id: ctx.orgId,
    p_team_id: teamId,
    p_team_label: ctx.department?.trim() || null,
    p_week: window.week,
    p_mood: mood,
    p_energy: energy,
    p_workload: workload,
    p_support: support,
    p_recognition: recognition,
    p_rotating_key: rotatingKey,
    p_rotating_value: rotatingValue,
  });
  if (error) {
    const msg = error.message || "";
    if (/already_answered/i.test(msg)) return NextResponse.json({ error: "ALREADY" }, { status: 409 });
    if (/window_closed|wrong_week/i.test(msg)) return NextResponse.json({ error: "WINDOW_CLOSED" }, { status: 403 });
    return NextResponse.json({ error: "SUBMIT_FAILED" }, { status: 500 });
  }

  try {
    const ciphertext = encryptPulseHistory(ctx.userId, {
      week: window.week,
      mood,
      energy,
      workload,
      support,
      recognition,
      rotatingKey,
      rotatingValue,
      note,
    });
    await userDb.from("pulse_private_history").upsert({
      user_id: ctx.userId,
      week: window.week,
      ciphertext,
    });
  } catch {
    /* l’anonymat public est déjà écrit ; l’historique privé est best-effort */
  }

  return NextResponse.json({ ok: true, week: window.week });
}
