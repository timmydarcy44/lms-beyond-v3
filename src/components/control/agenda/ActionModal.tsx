"use client";

import { useState } from "react";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import type { AgendaEvent, AgendaMember } from "@/lib/control/agenda/types";

const field = "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

export function ActionModal({
  members,
  viewerId,
  events,
  initial,
  onClose,
  onSave,
}: {
  members: AgendaMember[];
  viewerId: string;
  events: AgendaEvent[];
  initial?: { title?: string; assigneeIds?: string[]; sourceEventId?: string | null; organizationId?: string | null };
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [assigneeIds, setAssigneeIds] = useState<string[]>(
    initial?.assigneeIds?.length
      ? initial.assigneeIds
      : members.some((member) => member.id === viewerId)
        ? [viewerId]
        : members.slice(0, 1).map((member) => member.id),
  );
  const [withLabel, setWithLabel] = useState("");
  const [channelLabel, setChannelLabel] = useState("");
  const [dueDate, setDueDate] = useState(agendaTodayKey());
  const [sourceEventId, setSourceEventId] = useState(initial?.sourceEventId ?? "");
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="action-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#1E2747] bg-[#111831] p-5"
        onClick={(click) => click.stopPropagation()}
      >
        <h2 id="action-modal-title" className="text-lg font-extrabold text-[#EEF0F8]">
          Nouvelle action
        </h2>
        <div className="mt-4 space-y-3">
          <input className={field} placeholder="Quoi" value={title} onChange={(change) => setTitle(change.target.value)} />
          <fieldset>
            <legend className="text-sm text-[#8F98B8]">Qui</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {members.map((member) => {
                const on = assigneeIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setAssigneeIds((current) => (on ? current.filter((id) => id !== member.id) : [...current, member.id]))}
                    className="rounded-full border px-3 py-1 text-sm text-[#EEF0F8]"
                    style={{ borderColor: on ? member.color : "#1E2747" }}
                  >
                    {member.firstName}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <input className={field} placeholder="Avec qui" value={withLabel} onChange={(change) => setWithLabel(change.target.value)} />
          <input className={field} placeholder="Où / canal" value={channelLabel} onChange={(change) => setChannelLabel(change.target.value)} />
          <label className="block text-sm text-[#8F98B8]">
            Échéance
            <input type="date" className={`${field} mt-1`} value={dueDate} onChange={(change) => setDueDate(change.target.value)} />
          </label>
          <label className="block text-sm text-[#8F98B8]">
            RDV lié
            <select className={`${field} mt-1`} value={sourceEventId} onChange={(change) => setSourceEventId(change.target.value)}>
              <option value="">Aucun</option>
              {events
                .filter((event) => !event.isPrivateMasked && !event.isExternal)
                .map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-3 py-2 text-sm text-[#8F98B8]">
            Annuler
          </button>
          <button
            type="button"
            disabled={busy || !title.trim()}
            onClick={() => {
              setBusy(true);
              void onSave({
                title,
                assigneeIds,
                withLabel,
                channelLabel,
                dueDate,
                sourceEventId: sourceEventId || null,
                organizationId: initial?.organizationId ?? null,
              }).finally(() => setBusy(false));
            }}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070C1C]"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
