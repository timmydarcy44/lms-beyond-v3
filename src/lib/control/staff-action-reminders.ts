import { isJeromePicotEmail, jeromePicotHiddenBcc } from "@/lib/auth/jerome-picot";
import { parisDateKey } from "@/lib/care/working-days";
import { PIPELINE_BTOB_CONTACT_OWNERS } from "@/lib/crm/pipeline-btob-owners";
import { isRemindableFollowup } from "@/lib/crm/followup-entry";
import { sendEmail } from "@/lib/email/resend-client";
import {
  addCalendarDaysKey,
  canonicalStaffOwnerEmail,
  classifyStaffActionWave,
  staffOwnerMatches,
  type StaffActionWave,
} from "@/lib/control/staff-action-owner";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { notifyAgendaEventScheduled } from "@/lib/control/agenda/notify-scheduled";

export type StaffActionSource =
  | "pipeline"
  | "pipeline_journal"
  | "prescripteur"
  | "prescripteur_journal"
  | "org"
  | "qualiopi"
  | "cfa";
export type StaffReminderSource = StaffActionSource | "agenda" | "agenda_event";
export type { StaffActionWave };
export {
  addCalendarDaysKey,
  canonicalStaffOwnerEmail,
  classifyStaffActionWave,
  staffOwnerMatches,
};

export type StaffDatedAction = {
  source: StaffReminderSource;
  sourceId: string;
  title: string;
  company: string;
  contact: string;
  dueDate: string;
  ownerEmail: string;
  href: string;
  phone: string;
  email: string;
  linkedin: string;
  channelHint: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function fallbackDatedTitle(value: unknown) {
  return text(value) || "Action prévue";
}

export function parisTodayKey(now = new Date()) {
  return parisDateKey(now.toISOString());
}

function dateKeyFromValue(value: unknown) {
  const raw = text(value);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.slice(0, 10)) && raw.length <= 10) return raw.slice(0, 10);
  try {
    return parisDateKey(raw);
  } catch {
    return raw.slice(0, 10);
  }
}

function inRange(due: string, fromDate?: string, toDate?: string) {
  if (fromDate && due < fromDate) return false;
  if (toDate && due > toDate) return false;
  return true;
}

function pushUnique(actions: StaffDatedAction[], item: StaffDatedAction) {
  const key = `${item.ownerEmail}|${item.dueDate}|${item.title.toLowerCase()}|${item.href}`;
  if (actions.some((row) => `${row.ownerEmail}|${row.dueDate}|${row.title.toLowerCase()}|${row.href}` === key)) {
    return;
  }
  actions.push(item);
}

function resolveOwnerFromName(name: string, managers: Array<{ email: string; name: string }>) {
  const needle = name.trim().toLowerCase();
  if (!needle) return "";
  const pipeline = PIPELINE_BTOB_CONTACT_OWNERS.find((owner) => owner.label.toLowerCase() === needle);
  if (pipeline) return canonicalStaffOwnerEmail(pipeline.email);
  const manager = managers.find((row) => row.name === needle || row.name.includes(needle) || needle.includes(row.name));
  return canonicalStaffOwnerEmail(manager?.email);
}

export async function loadStaffDatedActions(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  opts?: { fromDate?: string; toDate?: string },
): Promise<StaffDatedAction[]> {
  const fromDate = opts?.fromDate;
  const toDate = opts?.toDate;
  const actions: StaffDatedAction[] = [];

  const deals = await db
    .from("crm_pipeline_deals")
    .select(
      "id, company_name, contact_first_name, contact_last_name, email, phone, contact_linkedin, stage_slug, contact_owner_email, next_action, next_action_date, pipeline_type",
    )
    .not("next_action_date", "is", null)
    .limit(1000);
  if (!deals.error) {
    for (const row of deals.data ?? []) {
      if (text(row.pipeline_type) === "btoc") continue;
      if (text(row.stage_slug) === "echec") continue;
      const dueDate = dateKeyFromValue(row.next_action_date);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const title = fallbackDatedTitle(row.next_action);
      const ownerEmail = canonicalStaffOwnerEmail(text(row.contact_owner_email));
      pushUnique(actions, {
        source: "pipeline",
        sourceId: text(row.id),
        title,
        company: text(row.company_name),
        contact: `${text(row.contact_first_name)} ${text(row.contact_last_name)}`.trim(),
        dueDate,
        ownerEmail,
        href: `/super/crm/pipeline-btob/${text(row.id)}`,
        phone: text(row.phone),
        email: text(row.email),
        linkedin: text(row.contact_linkedin),
        channelHint: title,
      });
    }
  }

  const journal = await db
    .from("crm_pipeline_deal_actions")
    .select("id, deal_id, title, notes, entry_kind, due_date, done_at, created_by_email")
    .eq("entry_kind", "action")
    .not("due_date", "is", null)
    .is("done_at", null)
    .limit(500);
  if (journal.error && /entry_kind|due_date/i.test(journal.error.message)) {
    /* schéma pas encore migré : pas de journal daté */
  } else if (!journal.error) {
    const dealIds = Array.from(new Set((journal.data ?? []).map((row) => text(row.deal_id)).filter(Boolean)));
    const dealMap = new Map<string, Record<string, unknown>>();
    if (dealIds.length) {
      const dealsForJournal = await db
        .from("crm_pipeline_deals")
        .select("id, company_name, contact_first_name, contact_last_name, contact_owner_email")
        .in("id", dealIds);
      for (const deal of dealsForJournal.data ?? []) dealMap.set(text(deal.id), deal as Record<string, unknown>);
    }
    for (const row of journal.data ?? []) {
      if (
        !isRemindableFollowup({
          entryKind: text(row.entry_kind) || "action",
          dueDate: row.due_date ? String(row.due_date) : null,
          doneAt: row.done_at ? String(row.done_at) : null,
        })
      ) {
        continue;
      }
      const dueDate = dateKeyFromValue(row.due_date);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const deal = dealMap.get(text(row.deal_id));
      const title = text(row.title) || text(row.notes) || "Action";
      pushUnique(actions, {
        source: "pipeline_journal",
        sourceId: text(row.id),
        title,
        company: text(deal?.company_name),
        contact: `${text(deal?.contact_first_name)} ${text(deal?.contact_last_name)}`.trim(),
        dueDate,
        ownerEmail: canonicalStaffOwnerEmail(text(deal?.contact_owner_email) || text(row.created_by_email)),
        href: `/super/crm/pipeline-btob/${text(row.deal_id)}`,
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  const prescripteurs = await db
    .from("crm_pipeline_prescripteurs")
    .select("id, first_name, last_name, company_name, next_action, next_action_date, contact_owner_email")
    .not("next_action_date", "is", null)
    .limit(500);
  if (!prescripteurs.error) {
    for (const row of prescripteurs.data ?? []) {
      const dueDate = dateKeyFromValue(row.next_action_date);
      const title = fallbackDatedTitle(row.next_action);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      pushUnique(actions, {
        source: "prescripteur",
        sourceId: text(row.id),
        title,
        company: text(row.company_name),
        contact: `${text(row.first_name)} ${text(row.last_name)}`.trim(),
        dueDate,
        ownerEmail: canonicalStaffOwnerEmail(text(row.contact_owner_email)),
        href: "/super/crm/pipeline/prescripteurs",
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  const prescripteurJournal = await db
    .from("crm_pipeline_prescripteur_actions")
    .select("id, prescripteur_id, title, notes, entry_kind, due_date, done_at, created_by_email")
    .eq("entry_kind", "action")
    .not("due_date", "is", null)
    .is("done_at", null)
    .limit(500);
  if (prescripteurJournal.error && /entry_kind|due_date|done_at/i.test(prescripteurJournal.error.message)) {
    /* schéma pas encore migré */
  } else if (!prescripteurJournal.error) {
    const ids = Array.from(new Set((prescripteurJournal.data ?? []).map((row) => text(row.prescripteur_id)).filter(Boolean)));
    const map = new Map<string, Record<string, unknown>>();
    if (ids.length) {
      const rows = await db
        .from("crm_pipeline_prescripteurs")
        .select("id, first_name, last_name, company_name, contact_owner_email")
        .in("id", ids);
      for (const row of rows.data ?? []) map.set(text(row.id), row as Record<string, unknown>);
    }
    for (const row of prescripteurJournal.data ?? []) {
      if (
        !isRemindableFollowup({
          entryKind: text(row.entry_kind) || "action",
          dueDate: row.due_date ? String(row.due_date) : null,
          doneAt: row.done_at ? String(row.done_at) : null,
        })
      ) {
        continue;
      }
      const dueDate = dateKeyFromValue(row.due_date);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const person = map.get(text(row.prescripteur_id));
      const title = text(row.title) || text(row.notes) || "Action";
      pushUnique(actions, {
        source: "prescripteur_journal",
        sourceId: text(row.id),
        title,
        company: text(person?.company_name),
        contact: `${text(person?.first_name)} ${text(person?.last_name)}`.trim(),
        dueDate,
        ownerEmail: canonicalStaffOwnerEmail(text(person?.contact_owner_email) || text(row.created_by_email)),
        href: "/super/crm/pipeline/prescripteurs",
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  const orgs = await db
    .from("org_followups")
    .select("id, org_id, body, due_date, done_at, owner_email, created_by_email, entry_kind")
    .not("due_date", "is", null)
    .is("done_at", null)
    .limit(2000);
  if (!orgs.error) {
    const orgIds = Array.from(new Set((orgs.data ?? []).map((row) => text(row.org_id)).filter(Boolean)));
    const orgNames = new Map<string, string>();
    if (orgIds.length) {
      const orgRows = await db.from("organizations").select("id, name").in("id", orgIds);
      for (const org of orgRows.data ?? []) orgNames.set(text(org.id), text(org.name));
    }
    for (const row of orgs.data ?? []) {
      if (
        !isRemindableFollowup({
          entryKind: text(row.entry_kind),
          dueDate: row.due_date ? String(row.due_date) : null,
          doneAt: row.done_at ? String(row.done_at) : null,
        })
      ) {
        continue;
      }
      const dueDate = dateKeyFromValue(row.due_date);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const title = text(row.body);
      if (!title) continue;
      pushUnique(actions, {
        source: "org",
        sourceId: text(row.id),
        title,
        company: orgNames.get(text(row.org_id)) || "Compte client",
        contact: "",
        dueDate,
        ownerEmail: canonicalStaffOwnerEmail(text(row.owner_email) || text(row.created_by_email)),
        href: `/super/organisations/${text(row.org_id)}`,
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  const managersQuery = await db.from("account_managers").select("first_name, last_name, email");
  const managers = (managersQuery.error ? [] : managersQuery.data ?? []).map((row) => ({
    email: text(row.email),
    name: `${text(row.first_name)} ${text(row.last_name)}`.trim().toLowerCase(),
  }));

  const qualiopi = await db
    .from("crm_qualiopi_actions")
    .select("id, title, owner_name, due_at, status")
    .in("status", ["todo", "doing"])
    .not("due_at", "is", null)
    .limit(500);
  if (!qualiopi.error) {
    for (const row of qualiopi.data ?? []) {
      const dueDate = dateKeyFromValue(row.due_at);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const title = text(row.title);
      if (!title) continue;
      pushUnique(actions, {
        source: "qualiopi",
        sourceId: text(row.id),
        title,
        company: "Qualiopi",
        contact: text(row.owner_name),
        dueDate,
        ownerEmail: resolveOwnerFromName(text(row.owner_name), managers),
        href: "/super/crm/qualiopi",
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  const cfa = await db
    .from("cfa_company_activities")
    .select("id, company_id, next_action, next_action_at, done_at, actor_id")
    .is("done_at", null)
    .not("next_action_at", "is", null)
    .limit(500);
  if (!cfa.error) {
    const rows = cfa.data ?? [];
    const companyIds = Array.from(new Set(rows.map((row) => text(row.company_id)).filter(Boolean)));
    const actorIds = Array.from(new Set(rows.map((row) => text(row.actor_id)).filter(Boolean)));
    const names = new Map<string, string>();
    const emails = new Map<string, string>();
    if (companyIds.length) {
      const companies = await db.from("cfa_companies").select("id, company_name").in("id", companyIds);
      if (!companies.error) {
        for (const company of companies.data ?? []) {
          names.set(text(company.id), text(company.company_name));
        }
      }
    }
    if (actorIds.length) {
      const profiles = await db.from("profiles").select("id, email").in("id", actorIds);
      if (!profiles.error) {
        for (const profile of profiles.data ?? []) {
          emails.set(text(profile.id), canonicalStaffOwnerEmail(text(profile.email)));
        }
      }
    }
    for (const row of rows) {
      const dueDate = dateKeyFromValue(row.next_action_at);
      if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
      const title = text(row.next_action);
      if (!title) continue;
      const companyId = text(row.company_id);
      pushUnique(actions, {
        source: "cfa",
        sourceId: text(row.id),
        title,
        company: names.get(companyId) || "CFA",
        contact: "",
        dueDate,
        ownerEmail: emails.get(text(row.actor_id)) || "",
        href: companyId ? `/super/crm/cfa/companies/${companyId}` : "/super/crm/cfa",
        phone: "",
        email: "",
        linkedin: "",
        channelHint: title,
      });
    }
  }

  return actions.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title, "fr"));
}

async function alreadySent(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  action: StaffDatedAction,
  wave: StaffActionWave,
) {
  const result = await db
    .from("staff_action_reminders")
    .select("id")
    .eq("source", action.source)
    .eq("source_id", action.sourceId)
    .eq("wave", wave)
    .eq("due_date", action.dueDate)
    .maybeSingle();
  if (result.error) return false;
  return Boolean(result.data?.id);
}

async function markSent(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  action: StaffDatedAction,
  wave: StaffActionWave,
) {
  await db.from("staff_action_reminders").insert({
    source: action.source,
    source_id: action.sourceId,
    owner_email: action.ownerEmail,
    due_date: action.dueDate,
    wave,
  });
  await db.from("staff_notifications").insert({
    owner_email: action.ownerEmail,
    title: wave === "day" ? "Rappel du jour" : "Rappel pour demain",
    body: action.title,
    href: action.href,
    due_date: action.dueDate,
    wave,
    source: action.source,
    source_id: action.sourceId,
  });
}

function formatDueLabel(dueDate: string) {
  return new Date(`${dueDate}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function buildEmailHtml(firstName: string, wave: StaffActionWave, items: StaffDatedAction[]) {
  const heading = wave === "day" ? "Rappel du jour" : "Rappel pour demain";
  const rows = items
    .map((item) => {
      const who = [item.company, item.contact].filter(Boolean).join(" · ");
      return `<li style="margin:0 0 10px;">
        <strong>${escapeHtml(item.title)}</strong><br/>
        <span style="color:#4b5563;font-size:13px;">${escapeHtml(who)} · ${escapeHtml(formatDueLabel(item.dueDate))}</span><br/>
        <a href="https://www.byound.fr${item.href}" style="font-size:13px;">Ouvrir dans Byound</a>
      </li>`;
    })
    .join("");
  return `
    <div style="font-family:system-ui,sans-serif;color:#111827;max-width:640px;">
      <p>Bonjour ${escapeHtml(firstName)},</p>
      <p>${heading} : <strong>${items.length}</strong> action${items.length > 1 ? "s" : ""} à traiter.</p>
      <ul style="padding-left:18px;">${rows}</ul>
      <p style="margin-top:24px;font-size:13px;color:#6b7280;">
        <a href="https://www.byound.fr/super">Ouvrir l’accueil Super</a>
      </p>
    </div>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function firstNameForOwner(email: string) {
  const owner = PIPELINE_BTOB_CONTACT_OWNERS.find((row) => canonicalStaffOwnerEmail(row.email) === email);
  if (owner) return owner.label.split(" ")[0] ?? "toi";
  if (isJeromePicotEmail(email)) return "Jérôme";
  return email.split("@")[0] || "toi";
}

async function loadAgendaOptInReminders(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  fromDate: string,
  toDate: string,
): Promise<StaffDatedAction[]> {
  const items: StaffDatedAction[] = [];
  const actionsRes = await db
    .from("agenda_actions")
    .select("id, title, with_label, due_date, status, created_by, alert")
    .eq("status", "a_faire")
    .eq("alert", true)
    .gte("due_date", fromDate)
    .lte("due_date", toDate);
  const actionRows = actionsRes.error ? [] : actionsRes.data ?? [];
  const actionIds = actionRows.map((row) => String(row.id));
  const assigneesRes = actionIds.length
    ? await db.from("agenda_action_assignees").select("action_id, user_id").in("action_id", actionIds)
    : { data: [] as Array<{ action_id: string; user_id: string }> };
  const userIds = new Set<string>();
  const assignees = new Map<string, string[]>();
  for (const row of assigneesRes.data ?? []) {
    const list = assignees.get(String(row.action_id)) ?? [];
    list.push(String(row.user_id));
    assignees.set(String(row.action_id), list);
    userIds.add(String(row.user_id));
  }
  for (const row of actionRows) userIds.add(String(row.created_by));

  const profiles = userIds.size
    ? await db.from("profiles").select("id, email").in("id", [...userIds])
    : { data: [] as Array<{ id: string; email: string | null }> };
  const emailById = new Map(
    (profiles.data ?? []).map((row) => [String(row.id), canonicalStaffOwnerEmail(text(row.email))]),
  );

  for (const row of actionRows) {
    const dueDate = dateKeyFromValue(row.due_date);
    if (!dueDate || !inRange(dueDate, fromDate, toDate)) continue;
    const owners = assignees.get(String(row.id)) ?? [];
    const assigneeIds = owners.length ? owners : [String(row.created_by)];
    for (const userId of assigneeIds) {
      const ownerEmail = emailById.get(userId) ?? "";
      if (!ownerEmail) continue;
      items.push({
        source: "agenda",
        sourceId: `${row.id}:${ownerEmail}`,
        title: text(row.title) || "Action",
        company: text(row.with_label),
        contact: "",
        dueDate,
        ownerEmail,
        href: "/super/agenda",
        phone: "",
        email: "",
        linkedin: "",
        channelHint: text(row.title),
      });
    }
  }

  return items;
}

async function sendAgendaEventEveReminders(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  todayKey: string,
) {
  const tomorrowKey = addCalendarDaysKey(todayKey, 1);
  const from = `${addCalendarDaysKey(todayKey, -1)}T00:00:00.000Z`;
  const to = `${addCalendarDaysKey(todayKey, 3)}T00:00:00.000Z`;
  const eventsRes = await db
    .from("agenda_events")
    .select("id, type, starts_at, alert")
    .lt("starts_at", to)
    .gte("starts_at", from);
  const rows = eventsRes.error && /alert/i.test(eventsRes.error.message)
    ? ((
        await db.from("agenda_events").select("id, type, starts_at").lt("starts_at", to).gte("starts_at", from)
      ).data ?? [])
    : (eventsRes.error ? [] : eventsRes.data ?? []);
  let sent = 0;
  const errors: string[] = [];
  for (const row of rows) {
    if (text(row.type) === "care_prive") continue;
    if ("alert" in row && row.alert === false) continue;
    const dueDate = dateKeyFromValue(row.starts_at);
    if (dueDate !== tomorrowKey) continue;
    const placeholder: StaffDatedAction = {
      source: "agenda_event",
      sourceId: String(row.id),
      title: "Rendez-vous",
      company: "",
      contact: "",
      dueDate: tomorrowKey,
      ownerEmail: "agenda",
      href: "/super/agenda",
      phone: "",
      email: "",
      linkedin: "",
      channelHint: "",
    };
    if (await alreadySent(db, placeholder, "eve")) continue;
    const result = await notifyAgendaEventScheduled({ eventId: String(row.id), kind: "reminder" });
    if (result.sent > 0) {
      await markSent(db, placeholder, "eve");
      sent += 1;
    } else if (result.skipped && result.skipped !== "aucun destinataire" && result.skipped !== "prive") {
      errors.push(`${row.id}: ${result.skipped}`);
    }
  }
  return { sent, errors };
}

export async function runStaffActionReminders(now = new Date()) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, sent: 0, skipped: "service indisponible" };
  const todayKey = parisTodayKey(now);
  const tomorrowKey = addCalendarDaysKey(todayKey, 1);
  const actions = [
    ...(await loadStaffDatedActions(db, { fromDate: todayKey, toDate: tomorrowKey })),
    ...(await loadAgendaOptInReminders(db, todayKey, tomorrowKey)),
  ];
  const eventReminders = await sendAgendaEventEveReminders(db, todayKey);
  const groups = new Map<string, { wave: StaffActionWave; items: StaffDatedAction[] }>();

  for (const action of actions) {
    const wave = classifyStaffActionWave(action.dueDate, todayKey);
    if (!wave) continue;
    const owner = canonicalStaffOwnerEmail(action.ownerEmail);
    if (!owner) continue;
    const pending: StaffDatedAction[] = [];
    if (await alreadySent(db, action, wave)) continue;
    pending.push(action);
    const key = `${owner}:${wave}`;
    const group = groups.get(key) ?? { wave, items: [] };
    group.items.push(...pending);
    groups.set(key, group);
  }

  let sent = 0;
  const errors: string[] = [];
  for (const [key, group] of groups) {
    const owner = key.split(":")[0] ?? "";
    if (!group.items.length) continue;
    const subject =
      group.wave === "day"
        ? `[Byound] Rappel du jour — ${group.items.length} action${group.items.length > 1 ? "s" : ""}`
        : `[Byound] Rappel demain — ${group.items.length} action${group.items.length > 1 ? "s" : ""}`;
    const result = await sendEmail({
      to: owner,
      subject,
      html: buildEmailHtml(firstNameForOwner(owner), group.wave, group.items),
      bcc: jeromePicotHiddenBcc(owner),
      skipBcc: true,
    });
    if (!result.success) {
      errors.push(`${owner}: ${result.error ?? "envoi impossible"}`);
      continue;
    }
    sent += 1;
    for (const item of group.items) {
      await markSent(db, item, group.wave);
    }
  }

  return {
    ok: true as const,
    sent: sent + eventReminders.sent,
    todayKey,
    tomorrowKey,
    candidates: actions.length,
    errors: [...errors, ...eventReminders.errors],
  };
}
