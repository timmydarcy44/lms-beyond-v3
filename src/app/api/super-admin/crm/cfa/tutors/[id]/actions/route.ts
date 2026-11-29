import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { loadTutorFile } from "@/lib/cfa/load-tutor-file";
import { attachApprenticeToTutor, remindTutorTasks, sendTutorMessage } from "@/lib/cfa/tutor-file-actions";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Session requise" }, { status: 401 });
  const { id } = await params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");
  const file = await loadTutorFile(db, id);
  if (!file) return NextResponse.json({ error: "Tuteur introuvable" }, { status: 404 });
  const userId = file.tutor.userId;

  if (action === "attach") {
    const applicationId = String(body.applicationId ?? "").trim();
    if (!applicationId) return NextResponse.json({ error: "Apprenti manquant." }, { status: 400 });
    const result = await attachApprenticeToTutor(db, {
      companyTutorId: id,
      applicationId,
      createdBy: session.id,
    });
    if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
    const next = await loadTutorFile(db, id);
    return NextResponse.json({ ...next, warning: result.warning });
  }

  if (action === "message") {
    if (!userId) return NextResponse.json({ error: "Le tuteur n’a pas encore activé son espace." }, { status: 400 });
    const text = String(body.body ?? "").trim();
    if (!text) return NextResponse.json({ error: "Message vide." }, { status: 400 });
    const sent = await sendTutorMessage(db, {
      tutorUserId: userId,
      staffId: session.id,
      body: text,
      aboutLearnerId: body.aboutLearnerId ? String(body.aboutLearnerId) : null,
      email: file.tutor.email,
      isTest: file.tutor.isTest,
    });
    if (sent.error) return NextResponse.json({ error: sent.error }, { status: 400 });
    return NextResponse.json(await loadTutorFile(db, id));
  }

  if (action === "remind") {
    if (!userId) return NextResponse.json({ error: "Le tuteur n’a pas encore activé son espace." }, { status: 400 });
    const ids = Array.isArray(body.taskIds) ? body.taskIds.map(String) : [];
    const selected = file.tasks.filter((task) => task.status !== "fait" && (ids.length ? ids.includes(task.id) : task.status !== "a_venir"));
    const result = await remindTutorTasks(db, {
      tutorUserId: userId,
      email: file.tutor.email,
      isTest: file.tutor.isTest,
      firstName: file.tutor.firstName || file.tutor.displayName,
      staffId: session.id,
      tasks: selected.map((task) => ({ kind: task.kind, taskId: task.taskId, title: task.title })),
    });
    return NextResponse.json({ ...(await loadTutorFile(db, id)), remind: result });
  }

  if (action === "note" || action === "call") {
    if (!userId) return NextResponse.json({ error: "Compte tuteur manquant." }, { status: 400 });
    const text = String(body.body ?? "").trim();
    if (!text) return NextResponse.json({ error: "Précisez le contenu." }, { status: 400 });
    const inserted = await db.from("tutor_staff_notes").insert({
      tutor_user_id: userId,
      company_tutor_id: id,
      author_id: session.id,
      kind: action === "call" ? "call" : "internal",
      body: text,
      occurred_at: body.occurredAt ? String(body.occurredAt) : new Date().toISOString(),
    });
    if (inserted.error) return NextResponse.json({ error: inserted.error.message }, { status: 400 });
    return NextResponse.json(await loadTutorFile(db, id));
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
}
