"use client";

import { useState } from "react";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import type { AgendaMember } from "@/lib/control/agenda/types";
import { AgendaOrgPicker } from "@/components/control/agenda/AgendaOrgPicker";

const field = "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

export function ActionModal({
  members,
  viewerId,
  initial,
  onClose,
  onSave,
}: {
  members: AgendaMember[];
  viewerId: string;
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
  const [dueDate, setDueDate] = useState(agendaTodayKey());
  const [party, setParty] = useState({
    organizationId: initial?.organizationId ?? "",
    organizationName: "",
    contactName: "",
    contactEmail: "",
    pipelineDealId: "",
  });
  const [alert, setAlert] = useState(true);
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="action-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border border-[#1E2747] bg-[#111831] p-5"
        onClick={(click) => click.stopPropagation()}
      >
        <h2 id="action-modal-title" className="text-lg font-extrabold text-[#EEF0F8]">
          Nouvelle action
        </h2>
        <div className="mt-4 space-y-3">
          <label className="block text-sm text-[#8F98B8]">
            Titre
            <input className={`${field} mt-1`} value={title} onChange={(change) => setTitle(change.target.value)} />
          </label>
          <label className="block text-sm text-[#8F98B8]">
            Date
            <input type="date" className={`${field} mt-1`} value={dueDate} onChange={(change) => setDueDate(change.target.value)} />
          </label>
          <fieldset>
            <legend className="text-sm text-[#8F98B8]">Participants</legend>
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
          <AgendaOrgPicker value={party} onChange={setParty} />
          <label className="flex items-start gap-2 text-sm text-[#EEF0F8]">
            <input type="checkbox" className="mt-1" checked={alert} onChange={(change) => setAlert(change.target.checked)} />
            Recevoir un message d’alerte
          </label>
          {alert ? (
            <p className="text-[12px] text-[#8F98B8]">Un mail et une notification la veille et le jour même, pour les participants cochés.</p>
          ) : null}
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
                withLabel: [party.organizationName, party.contactName].filter(Boolean).join(" · "),
                channelLabel: "",
                dueDate,
                sourceEventId: initial?.sourceEventId ?? null,
                organizationId: party.organizationId || initial?.organizationId || null,
                alert,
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
