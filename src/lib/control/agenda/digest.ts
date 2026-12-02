import { looksLikeTestAccount } from "@/lib/control/test-account";
import { sendEmail } from "@/lib/email/resend-client";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { loadAgendaBoard, loadAgendaMembers } from "@/lib/control/agenda/load";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";

const LIVE_TEAM = new Set([
  "jerome.picot@byound.fr",
  "jerome.picot@edgebs.fr",
  "timmydarcy44@gmail.com",
  "jessica.contentin@byound.fr",
  "contentin.cabinet@gmail.com",
]);

function canSend(email: string) {
  if (looksLikeTestAccount({ email })) return true;
  if (process.env.AGENDA_DAILY_DIGEST_LIVE === "1") return true;
  if (LIVE_TEAM.has(email.toLowerCase())) return false;
  return false;
}

export async function runAgendaDailyDigest(now = new Date()) {
  if (process.env.AGENDA_DAILY_DIGEST !== "1") {
    return { ok: true as const, sent: 0, skipped: "flag AGENDA_DAILY_DIGEST inactif" };
  }
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, sent: 0, skipped: "service indisponible" };
  const today = agendaTodayKey(now);
  const from = `${today}T00:00:00.000Z`;
  const to = `${addCalendarDaysKey(today, 1)}T00:00:00.000Z`;
  const members = await loadAgendaMembers(db);
  let sent = 0;
  const errors: string[] = [];
  for (const member of members) {
    if (!canSend(member.email)) continue;
    const board = await loadAgendaBoard(member.id, { from, to });
    const events = board.events.filter((event) => event.participantIds.includes(member.id));
    const lateOrToday = board.actions.filter(
      (action) =>
        action.status === "a_faire" &&
        action.assigneeIds.includes(member.id) &&
        action.dueDate &&
        action.dueDate <= today,
    );
    if (!events.length && !lateOrToday.length) continue;
    const html = `<div style="font-family:system-ui,sans-serif;color:#111827">
      <p>Bonjour ${member.firstName},</p>
      <p>Récapitulatif agenda du ${today}.</p>
      <p><strong>Rendez-vous :</strong> ${events.length}</p>
      <ul>${events.map((event) => `<li>${event.title}</li>`).join("")}</ul>
      <p><strong>Actions en retard ou du jour :</strong> ${lateOrToday.length}</p>
      <ul>${lateOrToday.map((action) => `<li>${action.title}</li>`).join("")}</ul>
    </div>`;
    const result = await sendEmail({
      to: member.email,
      subject: `[Byound] Agenda du jour — ${events.length + lateOrToday.length} point${events.length + lateOrToday.length > 1 ? "s" : ""}`,
      html,
      skipBcc: true,
    });
    if (!result.success) errors.push(`${member.email}: ${result.error ?? "échec"}`);
    else sent += 1;
  }
  return { ok: true as const, sent, today, errors };
}
