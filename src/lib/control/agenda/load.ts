import { onlyUuids } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { memberFromProfile, memberIdForExternalFeed } from "@/lib/control/agenda/members";
import { isBusyPlaceholder, presentExternalEvent } from "@/lib/control/agenda/external";
import { purgeBusyExternalEvents } from "@/lib/control/agenda/purge-busy";
import { syncAgendaFeeds } from "@/lib/control/agenda/sync-feeds";
import { presentAgendaEvent } from "@/lib/control/agenda/privacy";
import { mergeAgendaActions, presentToolAction } from "@/lib/control/agenda/tool-actions";
import { addCalendarDaysKey, loadStaffDatedActions } from "@/lib/control/staff-action-reminders";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaBoard, AgendaMember } from "@/lib/control/agenda/types";

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function loadAgendaMembers(db: Db): Promise<AgendaMember[]> {
  const admins = await db.from("super_admins").select("user_id").eq("is_active", true);
  const ids = onlyUuids((admins.data ?? []).map((row) => String(row.user_id)));
  if (!ids.length) return [];
  const withColor = await db
    .from("profiles")
    .select("id, email, first_name, last_name, full_name, agenda_color")
    .in("id", ids);
  const rows = withColor.error
    ? ((await db.from("profiles").select("id, email, first_name, last_name, full_name").in("id", ids)).data ?? [])
    : (withColor.data ?? []);
  return rows
    .map((row) => memberFromProfile(row as Parameters<typeof memberFromProfile>[0]))
    .sort((a, b) => a.firstName.localeCompare(b.firstName, "fr"));
}

export async function loadAgendaBoard(
  viewerId: string,
  range: { from: string; to: string },
): Promise<AgendaBoard> {
  const db = getServiceRoleClient();
  if (!db) return { viewerId, members: [], events: [], actions: [] };
  const members = await loadAgendaMembers(db);
  const today = agendaTodayKey();
  await purgeBusyExternalEvents();

  const [eventsRes, partsRes, actionsRes, assigneesRes, externalRes, staffActions] = await Promise.all([
    db
      .from("agenda_events")
      .select(
        "id, title, type, starts_at, ends_at, all_day, location_type, location_label, visio_url, organization_id, organization_name, pipeline_deal_id, contact_name, contact_email, contact_role, objective, needs, next_step, present_ids, present_other, notes, report, created_by, alert",
      )
      .lt("starts_at", range.to)
      .gt("ends_at", range.from)
      .order("starts_at"),
    db.from("agenda_event_participants").select("event_id, user_id"),
    db
      .from("agenda_actions")
      .select("id, title, with_label, organization_id, channel_label, due_date, status, source_event_id, created_by, done_at, alert")
      .order("due_date", { ascending: true, nullsFirst: false }),
    db.from("agenda_action_assignees").select("action_id, user_id"),
    db
      .from("agenda_external_events")
      .select("id, feed_id, starts_at, ends_at, all_day, title, location")
      .lt("starts_at", range.to)
      .gt("ends_at", range.from),
    loadStaffDatedActions(db, {
      fromDate: addCalendarDaysKey(today, -90),
      toDate: addCalendarDaysKey(today, 180),
    }),
  ]);

  let eventRows = eventsRes.error ? [] : eventsRes.data ?? [];
  let actionRows = actionsRes.error ? [] : actionsRes.data ?? [];
  if (eventsRes.error && /alert|contact_email|needs|next_step|present_ids|present_other|organization_name|pipeline_deal_id/i.test(eventsRes.error.message)) {
    const retry = await db
      .from("agenda_events")
      .select(
        "id, title, type, starts_at, ends_at, all_day, location_type, location_label, visio_url, organization_id, contact_name, contact_role, objective, notes, report, created_by",
      )
      .lt("starts_at", range.to)
      .gt("ends_at", range.from)
      .order("starts_at");
    eventRows = retry.error ? [] : retry.data ?? [];
  }
  if (actionsRes.error && /alert/i.test(actionsRes.error.message)) {
    const retry = await db
      .from("agenda_actions")
      .select("id, title, with_label, organization_id, channel_label, due_date, status, source_event_id, created_by, done_at")
      .order("due_date", { ascending: true, nullsFirst: false });
    actionRows = retry.error ? [] : retry.data ?? [];
  }
  const participants = new Map<string, string[]>();
  for (const row of partsRes.data ?? []) {
    const list = participants.get(String(row.event_id)) ?? [];
    list.push(String(row.user_id));
    participants.set(String(row.event_id), list);
  }
  const orgIds = onlyUuids([
    ...eventRows.map((row) => text(row.organization_id)),
    ...actionRows.map((row) => text(row.organization_id)),
  ]);
  const orgs = orgIds.length
    ? await db.from("organizations").select("id, name").in("id", orgIds)
    : { data: [] as Array<{ id: string; name: string | null }> };
  const orgName = new Map((orgs.data ?? []).map((row) => [row.id, text(row.name)]));

  const events = eventRows
    .map((row) =>
      presentAgendaEvent(
        {
          ...row,
          participantIds: participants.get(row.id) ?? [],
          organizationName: orgName.get(text(row.organization_id)) || text(row.organization_name) || text(row.location_label),
        },
        viewerId,
      ),
    )
    .filter((event) => !isBusyPlaceholder(event));

  const eventTitle = new Map(events.map((event) => [event.id, event.title]));
  const assignees = new Map<string, string[]>();
  for (const row of assigneesRes.data ?? []) {
    const list = assignees.get(String(row.action_id)) ?? [];
    list.push(String(row.user_id));
    assignees.set(String(row.action_id), list);
  }

  const nativeActions: AgendaAction[] = actionRows.map((row) => ({
    id: row.id,
    title: text(row.title),
    withLabel: text(row.with_label),
    organizationId: row.organization_id ? String(row.organization_id) : null,
    organizationName: orgName.get(text(row.organization_id)) ?? "",
    channelLabel: text(row.channel_label),
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
    status: row.status === "fait" ? "fait" : "a_faire",
    sourceEventId: row.source_event_id ? String(row.source_event_id) : null,
    sourceEventTitle: row.source_event_id ? eventTitle.get(String(row.source_event_id)) ?? "" : "",
    assigneeIds: assignees.get(row.id) ?? [],
    createdBy: String(row.created_by),
    doneAt: row.done_at ? String(row.done_at) : null,
    alert: row.alert !== false,
    origin: "agenda" as const,
  }));
  const toolActions = staffActions.flatMap((item) => {
    const presented = presentToolAction(item, members);
    return presented ? [presented] : [];
  });
  const actions = mergeAgendaActions(nativeActions, toolActions);

  let externalRows = externalRes.error ? [] : externalRes.data ?? [];
  const enabledFeeds = await db.from("agenda_external_feeds").select("id").eq("enabled", true);
  if (!externalRows.length && (enabledFeeds.data ?? []).length) {
    await syncAgendaFeeds();
    const retry = await db
      .from("agenda_external_events")
      .select("id, feed_id, starts_at, ends_at, all_day, title, location")
      .lt("starts_at", range.to)
      .gt("ends_at", range.from);
    externalRows = retry.error ? [] : retry.data ?? [];
  }
  const feedIds = [...new Set(externalRows.map((row) => String(row.feed_id)))];
  const feeds = feedIds.length
    ? await db.from("agenda_external_feeds").select("id, user_id, label, import_mode, enabled").in("id", feedIds)
    : { data: [] as Array<{ id: string; user_id: string; label: string; import_mode: string; enabled: boolean }> };
  const feedById = new Map((feeds.data ?? []).map((row) => [row.id, row]));
  const externalEvents = externalRows.flatMap((row) => {
    const feed = feedById.get(String(row.feed_id));
    if (!feed || feed.enabled === false) return [];
    const presented = presentExternalEvent(
      {
        eventId: `ext-${row.id}`,
        user_id: memberIdForExternalFeed(
          { userId: String(feed.user_id), label: String(feed.label) },
          members,
        ),
        label: String(feed.label),
        import_mode: feed.import_mode === "full" ? "full" : "busy_only",
        title: row.title,
        location: row.location,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        all_day: row.all_day,
      },
      viewerId,
    );
    return isBusyPlaceholder(presented) ? [] : [presented];
  });

  return { viewerId, members, events: [...events, ...externalEvents], actions };
}

export async function countLateAgendaActions(viewerId: string, todayKey: string) {
  const db = getServiceRoleClient();
  if (!db) return 0;
  const assigned = await db.from("agenda_action_assignees").select("action_id").eq("user_id", viewerId);
  const ids = onlyUuids((assigned.data ?? []).map((row) => String(row.action_id)));
  let count = 0;
  if (ids.length) {
    const open = await db
      .from("agenda_actions")
      .select("id")
      .in("id", ids)
      .eq("status", "a_faire")
      .lt("due_date", todayKey);
    count += open.error ? 0 : (open.data ?? []).length;
  }
  const members = await loadAgendaMembers(db);
  const viewer = members.find((member) => member.id === viewerId);
  if (!viewer) return count;
  const staff = await loadStaffDatedActions(db, { fromDate: addCalendarDaysKey(todayKey, -90), toDate: todayKey });
  const extra = staff.filter((item) => {
    const presented = presentToolAction(item, members);
    return Boolean(presented?.assigneeIds.includes(viewerId) && presented.dueDate && presented.dueDate < todayKey);
  });
  return count + extra.length;
}
