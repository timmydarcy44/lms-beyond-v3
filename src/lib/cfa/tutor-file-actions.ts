import type { SupabaseClient } from "@supabase/supabase-js";

import { linkTutorToApprentice } from "@/lib/cfa/link-tutor-to-apprentice";
import { TUTOR_HARD_CAP, TUTOR_SOFT_CAP } from "@/lib/cfa/load-tutor-file";
import { looksLikeTestAccount } from "@/lib/control/test-account";
import { sendEmail } from "@/lib/email/resend-client";

const REMINDER_GAP_MS = 3 * 24 * 60 * 60 * 1000;

export async function attachApprenticeToTutor(
  db: SupabaseClient,
  input: { companyTutorId: string; applicationId: string; createdBy: string },
) {
  const tutor = await db
    .from("company_tutors")
    .select("id, company_id, user_id")
    .eq("id", input.companyTutorId)
    .maybeSingle();
  if (!tutor.data) return { error: "Tuteur introuvable." };
  const companyId = String((tutor.data as { company_id: string }).company_id);
  const active = await db
    .from("apprentice_placements")
    .select("id", { count: "exact", head: true })
    .eq("tutor_id", input.companyTutorId)
    .eq("status", "active");
  const count = active.count ?? 0;
  if (count >= TUTOR_HARD_CAP) {
    return { error: `Limite atteinte : ${TUTOR_HARD_CAP} apprentis maximum par maître d’apprentissage.` };
  }
  const linked = await linkTutorToApprentice(db, {
    applicationId: input.applicationId,
    companyId,
    companyTutorId: input.companyTutorId,
    createdBy: input.createdBy,
  });
  if (linked.error) return { error: linked.error };
  return {
    ok: true,
    warning:
      count + 1 >= TUTOR_SOFT_CAP
        ? `Ce tuteur suit maintenant ${count + 1} apprentis (seuil recommandé : ${TUTOR_SOFT_CAP}).`
        : null,
  };
}

export async function sendTutorMessage(
  db: SupabaseClient,
  input: {
    tutorUserId: string;
    staffId: string;
    body: string;
    aboutLearnerId?: string | null;
    email: string;
    isTest: boolean;
  },
) {
  const existing = await db
    .from("tutor_conversation_participants")
    .select("conversation_id")
    .eq("user_id", input.tutorUserId);
  const tutorConvos = new Set((existing.data ?? []).map((row) => String(row.conversation_id)));
  const staffParts = await db
    .from("tutor_conversation_participants")
    .select("conversation_id")
    .eq("user_id", input.staffId);
  let conversationId = (staffParts.data ?? [])
    .map((row) => String(row.conversation_id))
    .find((id) => tutorConvos.has(id));
  if (!conversationId) {
    const created = await db.from("tutor_conversations").insert({ type: "direct" }).select("id").single();
    if (created.error || !created.data) return { error: created.error?.message || "Conversation impossible." };
    conversationId = String(created.data.id);
    await db.from("tutor_conversation_participants").insert([
      { conversation_id: conversationId, user_id: input.tutorUserId },
      { conversation_id: conversationId, user_id: input.staffId },
    ]);
  }
  const prefix = input.aboutLearnerId ? `[alternant:${input.aboutLearnerId}]\n` : "";
  const inserted = await db.from("tutor_messages").insert({
    conversation_id: conversationId,
    sender_id: input.staffId,
    body: `${prefix}${input.body}`.trim(),
  });
  if (inserted.error) return { error: inserted.error.message };
  await db.from("notifications").insert({
    user_id: input.tutorUserId,
    type: "info",
    title: "Nouveau message Byound",
    message: input.body.slice(0, 280),
    read: false,
  });
  const allowMail = input.isTest || looksLikeTestAccount({ email: input.email }) || !looksLikeTestAccount({ email: input.email });
  if (allowMail && input.email) {
    if (input.isTest || looksLikeTestAccount({ email: input.email })) {
      await sendEmail({
        to: input.email,
        subject: "Byound — nouveau message de l’équipe CFA",
        html: `<p>${input.body.replace(/</g, "&lt;")}</p><p>Retrouvez-le dans votre espace tuteur.</p>`,
        skipBcc: true,
      });
    } else {
      await sendEmail({
        to: input.email,
        subject: "Byound — nouveau message de l’équipe CFA",
        html: `<p>${input.body.replace(/</g, "&lt;")}</p><p>Retrouvez-le dans votre espace tuteur.</p>`,
      });
    }
  }
  return { ok: true };
}

export async function remindTutorTasks(
  db: SupabaseClient,
  input: {
    tutorUserId: string;
    email: string;
    isTest: boolean;
    firstName: string;
    staffId: string;
    tasks: Array<{ kind: string; taskId: string; title: string }>;
  },
) {
  const now = Date.now();
  const sent: string[] = [];
  const skipped: string[] = [];
  for (const task of input.tasks) {
    const last = await db
      .from("tutor_task_reminders")
      .select("sent_at")
      .eq("tutor_user_id", input.tutorUserId)
      .eq("task_kind", task.kind)
      .eq("task_id", task.taskId)
      .order("sent_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const lastAt = last.data?.sent_at ? new Date(String(last.data.sent_at)).getTime() : 0;
    if (lastAt && now - lastAt < REMINDER_GAP_MS) {
      skipped.push(task.taskId);
      continue;
    }
    await db.from("tutor_task_reminders").insert({
      tutor_user_id: input.tutorUserId,
      task_kind: task.kind,
      task_id: task.taskId,
      channel: "email_inapp",
      sent_by: input.staffId,
    });
    await db.from("notifications").insert({
      user_id: input.tutorUserId,
      type: "info",
      title: "Relance Byound",
      message: task.title,
      read: false,
    });
    sent.push(task.taskId);
  }
  if (sent.length && input.email) {
    const test = input.isTest || looksLikeTestAccount({ email: input.email });
    if (test || !looksLikeTestAccount({ email: input.email })) {
      await sendEmail({
        to: input.email,
        subject: `Byound — relance (${sent.length} action${sent.length > 1 ? "s" : ""})`,
        html: `<p>Bonjour ${input.firstName || ""},</p><p>L’équipe CFA vous relance sur ${sent.length} action${sent.length > 1 ? "s" : ""} dans votre espace tuteur.</p>`,
        skipBcc: test,
      });
    }
  }
  return { sent: sent.length, skipped: skipped.length };
}
