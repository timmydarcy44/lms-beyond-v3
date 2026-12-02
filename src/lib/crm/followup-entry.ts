export type FollowupEntryKind = "note" | "action";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function isFollowupNoteType(actionType: string | null | undefined) {
  return String(actionType ?? "").trim() === "note";
}

export function resolveFollowupEntry(input: {
  entryKind?: string | null;
  actionType?: string | null;
  dueDate?: string | null;
  schedule?: boolean;
}): { ok: true; entryKind: FollowupEntryKind; dueDate: string | null } | { ok: false; error: string } {
  const requested = String(input.entryKind ?? "").trim();
  const note = requested === "note" || isFollowupNoteType(input.actionType);
  const due = String(input.dueDate ?? "").trim().slice(0, 10);
  const hasDue = DATE_ONLY.test(due);

  if (note) {
    return { ok: true, entryKind: "note", dueDate: null };
  }

  if (input.schedule === true || hasDue) {
    if (!hasDue) {
      return { ok: false, error: "Une action à venir doit avoir une date." };
    }
    return { ok: true, entryKind: "action", dueDate: due };
  }

  return { ok: true, entryKind: "action", dueDate: null };
}

export function isRemindableFollowup(input: {
  entryKind?: string | null;
  dueDate?: string | null;
  doneAt?: string | null;
}) {
  if (input.doneAt) return false;
  if (String(input.entryKind ?? "") === "note") return false;
  const due = String(input.dueDate ?? "").trim().slice(0, 10);
  return DATE_ONLY.test(due);
}
