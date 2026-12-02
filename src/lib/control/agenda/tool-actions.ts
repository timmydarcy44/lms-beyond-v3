import type { StaffActionSource, StaffDatedAction } from "@/lib/control/staff-action-reminders";
import { canonicalStaffOwnerEmail } from "@/lib/control/staff-action-owner";
import { getServiceRoleClient } from "@/lib/supabase/server";
import type { AgendaAction, AgendaMember } from "@/lib/control/agenda/types";

const PREFIX = "tool:";

const SOURCE_LABEL: Record<StaffActionSource, string> = {
  pipeline: "Pipeline",
  pipeline_journal: "Pipeline",
  prescripteur: "Prescripteur",
  prescripteur_journal: "Prescripteur",
  org: "Compte client",
  qualiopi: "Qualiopi",
  cfa: "CFA",
};

export function encodeToolActionId(source: StaffActionSource, sourceId: string) {
  return `${PREFIX}${source}:${sourceId}`;
}

export function parseToolActionId(id: string): { source: StaffActionSource; sourceId: string } | null {
  if (!id.startsWith(PREFIX)) return null;
  const rest = id.slice(PREFIX.length);
  const colon = rest.indexOf(":");
  if (colon <= 0) return null;
  const source = rest.slice(0, colon) as StaffActionSource;
  const sourceId = rest.slice(colon + 1);
  if (!sourceId || !(source in SOURCE_LABEL)) return null;
  return { source, sourceId };
}

function memberForOwner(members: AgendaMember[], ownerEmail: string) {
  const owner = canonicalStaffOwnerEmail(ownerEmail);
  if (!owner) return null;
  return members.find((member) => canonicalStaffOwnerEmail(member.email) === owner) ?? null;
}

function orgIdFromHref(href: string) {
  const match = href.match(/\/super\/organisations\/([0-9a-f-]{36})/i);
  return match?.[1] ?? null;
}

export function presentToolAction(item: StaffDatedAction, members: AgendaMember[]): AgendaAction | null {
  if (!(item.source in SOURCE_LABEL)) return null;
  const source = item.source as StaffActionSource;
  const member = memberForOwner(members, item.ownerEmail);
  if (!member) return null;
  const withLabel = [item.company, item.contact].filter(Boolean).join(" · ");
  return {
    id: encodeToolActionId(source, item.sourceId),
    title: item.title,
    withLabel,
    organizationId: source === "org" ? orgIdFromHref(item.href) : null,
    organizationName: item.company,
    channelLabel: SOURCE_LABEL[source],
    dueDate: item.dueDate,
    status: "a_faire",
    sourceEventId: null,
    sourceEventTitle: "",
    assigneeIds: [member.id],
    createdBy: member.id,
    doneAt: null,
    alert: true,
    href: item.href,
    origin: "tool",
  };
}

export function mergeAgendaActions(native: AgendaAction[], tool: AgendaAction[]) {
  const seen = new Set(
    native.map((action) => `${action.assigneeIds.slice().sort().join(",")}|${action.dueDate ?? ""}|${action.title.trim().toLowerCase()}`),
  );
  const extra = tool.filter((action) => {
    const key = `${action.assigneeIds.slice().sort().join(",")}|${action.dueDate ?? ""}|${action.title.trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...native, ...extra].sort((a, b) => {
    const left = a.dueDate ?? "9999-99-99";
    const right = b.dueDate ?? "9999-99-99";
    return left.localeCompare(right) || a.title.localeCompare(b.title, "fr");
  });
}

export async function setToolActionStatus(id: string, status: "a_faire" | "fait") {
  const parsed = parseToolActionId(id);
  if (!parsed) return { error: "Action introuvable", status: 404 as const };
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const done = status === "fait" ? new Date().toISOString() : null;

  if (parsed.source === "pipeline_journal") {
    const updated = await db.from("crm_pipeline_deal_actions").update({ done_at: done }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "prescripteur_journal") {
    const updated = await db.from("crm_pipeline_prescripteur_actions").update({ done_at: done }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "org") {
    const updated = await db.from("org_followups").update({ done_at: done }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "cfa") {
    const updated = await db.from("cfa_company_activities").update({ done_at: done }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "qualiopi") {
    const updated = await db
      .from("crm_qualiopi_actions")
      .update({ status: status === "fait" ? "done" : "todo" })
      .eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "pipeline") {
    if (status === "a_faire") return { error: "Rouvrir depuis le pipeline", status: 400 as const };
    const updated = await db.from("crm_pipeline_deals").update({ next_action_date: null }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  if (parsed.source === "prescripteur") {
    if (status === "a_faire") return { error: "Rouvrir depuis les prescripteurs", status: 400 as const };
    const updated = await db.from("crm_pipeline_prescripteurs").update({ next_action_date: null }).eq("id", parsed.sourceId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    return { status: 200 as const };
  }
  return { error: "Source inconnue", status: 400 as const };
}
