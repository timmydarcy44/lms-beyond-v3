import { jeromePicotHiddenBcc } from "@/lib/auth/jerome-picot";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { canonicalStaffOwnerEmail } from "@/lib/control/staff-action-owner";
import { sendEmail } from "@/lib/email/resend-client";
import {
  firstNameForObjectif,
  getAgendaDailyObjectifEmail,
} from "@/lib/emails/templates/agenda-daily-objectif";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type AgendaTodayMission = {
  id: string;
  title: string;
  withLabel: string;
  ownerIds: string[];
};

export function ownerIdsForMission(input: { createdBy: string; assigneeIds: string[] }) {
  const assigned = input.assigneeIds.filter(Boolean);
  return assigned.length ? assigned : [input.createdBy].filter(Boolean);
}

export function missionsDueOnDay(
  rows: Array<{
    id: string;
    title: string;
    withLabel?: string | null;
    dueDate: string | null;
    status: string;
    createdBy: string;
    assigneeIds: string[];
  }>,
  dayKey: string,
): AgendaTodayMission[] {
  return rows
    .filter((row) => row.status !== "fait" && row.dueDate === dayKey && row.title.trim())
    .map((row) => ({
      id: row.id,
      title: row.title.trim(),
      withLabel: String(row.withLabel ?? "").trim(),
      ownerIds: ownerIdsForMission({ createdBy: row.createdBy, assigneeIds: row.assigneeIds }),
    }))
    .filter((row) => row.ownerIds.length);
}

export function groupMissionsByOwner(missions: AgendaTodayMission[]) {
  const byOwner = new Map<string, AgendaTodayMission[]>();
  for (const mission of missions) {
    for (const ownerId of mission.ownerIds) {
      const list = byOwner.get(ownerId) ?? [];
      if (!list.some((item) => item.id === mission.id)) list.push(mission);
      byOwner.set(ownerId, list);
    }
  }
  return byOwner;
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function runAgendaDailyObjectifMails(now = new Date()) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, sent: 0, skipped: "service indisponible" };
  const todayKey = agendaTodayKey(now);

  const actionsRes = await db
    .from("agenda_actions")
    .select("id, title, with_label, due_date, status, created_by")
    .eq("status", "a_faire")
    .eq("due_date", todayKey);
  const actionRows = actionsRes.error ? [] : actionsRes.data ?? [];
  if (!actionRows.length) {
    return { ok: true as const, sent: 0, todayKey, people: 0 };
  }

  const actionIds = actionRows.map((row) => String(row.id));
  const assigneesRes = await db
    .from("agenda_action_assignees")
    .select("action_id, user_id")
    .in("action_id", actionIds);
  const assignees = new Map<string, string[]>();
  for (const row of assigneesRes.data ?? []) {
    const list = assignees.get(String(row.action_id)) ?? [];
    list.push(String(row.user_id));
    assignees.set(String(row.action_id), list);
  }

  const missions = missionsDueOnDay(
    actionRows.map((row) => ({
      id: String(row.id),
      title: text(row.title),
      withLabel: text(row.with_label),
      dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
      status: text(row.status) || "a_faire",
      createdBy: String(row.created_by),
      assigneeIds: assignees.get(String(row.id)) ?? [],
    })),
    todayKey,
  );
  const grouped = groupMissionsByOwner(missions);
  if (!grouped.size) {
    return { ok: true as const, sent: 0, todayKey, people: 0 };
  }

  const userIds = [...grouped.keys()];
  const profiles = await db
    .from("profiles")
    .select("id, email, first_name, full_name")
    .in("id", userIds);
  const profileById = new Map(
    (profiles.data ?? []).map((row) => [
      String(row.id),
      {
        email: canonicalStaffOwnerEmail(text(row.email)),
        firstName: text(row.first_name),
        fullName: text(row.full_name),
      },
    ]),
  );

  let sent = 0;
  const errors: string[] = [];
  for (const [userId, items] of grouped) {
    const profile = profileById.get(userId);
    const email = profile?.email ?? "";
    if (!email || !email.includes("@")) continue;
    if (email.includes("+test") || email.includes("+demo")) continue;

    const already = await db
      .from("staff_action_reminders")
      .select("id")
      .eq("source", "agenda_daily")
      .eq("source_id", userId)
      .eq("wave", "day")
      .eq("due_date", todayKey)
      .maybeSingle();
    if (already.data?.id) continue;

    const firstName = firstNameForObjectif({
      firstName: profile?.firstName,
      fullName: profile?.fullName,
      email,
    });
    const mail = getAgendaDailyObjectifEmail({
      firstName,
      items: items.map((item) => ({ title: item.title, withLabel: item.withLabel })),
    });
    if (!mail) continue;

    const result = await sendEmail({
      to: email,
      subject: mail.subject,
      html: mail.html,
      bcc: jeromePicotHiddenBcc(email),
      skipBcc: true,
      tags: { kind: "agenda_daily_objectif" },
    });
    if (!result.success) {
      errors.push(`${email}: ${result.error ?? "envoi impossible"}`);
      continue;
    }
    await db.from("staff_action_reminders").insert({
      source: "agenda_daily",
      source_id: userId,
      owner_email: email,
      due_date: todayKey,
      wave: "day",
    });
    sent += 1;
  }

  return { ok: true as const, sent, todayKey, people: grouped.size, errors };
}
