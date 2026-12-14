"use client";

import { useState } from "react";
import { EVENT_TYPE_LABELS, LOCATION_LABELS } from "@/lib/control/agenda/labels";
import { parisMinutes, parisWallToUtcIso, agendaTodayKey } from "@/lib/control/agenda/dates";
import { parisDateKey } from "@/lib/care/working-days";
import { AGENDA_EVENT_TYPES, type AgendaEvent, type AgendaEventType, type AgendaMember } from "@/lib/control/agenda/types";
import { AgendaOrgPicker } from "@/components/control/agenda/AgendaOrgPicker";

const field = "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

function splitIso(iso: string) {
  const key = parisDateKey(iso);
  const minutes = parisMinutes(iso);
  return {
    date: key,
    time: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
  };
}

export function EventModal({
  members,
  viewerId,
  initial,
  onClose,
  onSave,
  onDelete,
  error,
}: {
  members: AgendaMember[];
  viewerId: string;
  initial?: Partial<AgendaEvent> & { startsAt?: string; endsAt?: string };
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onDelete?: () => Promise<void>;
  error?: string;
}) {
  const start = initial?.startsAt ? splitIso(initial.startsAt) : { date: agendaTodayKey(), time: "09:00" };
  const end = initial?.endsAt ? splitIso(initial.endsAt) : { date: start.date, time: "10:00" };
  const [title, setTitle] = useState(initial?.title ?? "");
  const [type, setType] = useState<AgendaEventType>(initial?.type ?? "rdv_prospect");
  const [date, setDate] = useState(start.date);
  const [startTime, setStartTime] = useState(start.time);
  const [endTime, setEndTime] = useState(end.time);
  const [participantIds, setParticipantIds] = useState<string[]>(
    initial?.participantIds?.length
      ? initial.participantIds
      : members.some((member) => member.id === viewerId)
        ? [viewerId]
        : members.slice(0, 1).map((member) => member.id),
  );
  const [locationType, setLocationType] = useState(initial?.locationType ?? "visio");
  const [locationLabel, setLocationLabel] = useState(initial?.locationLabel ?? "");
  const [visioUrl, setVisioUrl] = useState(initial?.visioUrl ?? "");
  const [party, setParty] = useState({
    organizationId: initial?.organizationId ?? "",
    organizationName: initial?.organizationName ?? "",
    contactName: initial?.contactName ?? "",
    contactEmail: initial?.contactEmail ?? "",
    pipelineDealId: initial?.pipelineDealId ?? "",
  });
  const [allDay, setAllDay] = useState(initial?.allDay === true);
  const [inviteSend, setInviteSend] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [alert, setAlert] = useState(initial?.alert !== false);
  const [busy, setBusy] = useState(false);
  const care = type === "care_prive";

  async function save() {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    setBusy(true);
    try {
    await onSave({
      title,
      type,
      allDay,
      startsAt: parisWallToUtcIso(date, allDay ? 0 : sh, allDay ? 0 : sm),
      endsAt: parisWallToUtcIso(date, allDay ? 23 : eh, allDay ? 59 : em),
      participantIds,
      locationType: care ? null : locationType,
      locationLabel: care ? "" : locationLabel,
      visioUrl: care ? "" : visioUrl,
      organizationId: care ? null : party.organizationId || null,
      organizationName: care ? "" : party.organizationName,
      pipelineDealId: care ? null : party.pipelineDealId || null,
      contactName: care ? "" : party.contactName,
      contactEmail: care ? "" : party.contactEmail,
      contactRole: initial?.contactRole ?? "",
      objective: initial?.objective ?? "",
      needs: initial?.needs ?? "",
      nextStep: initial?.nextStep ?? "",
      presentIds: initial?.presentIds ?? [],
      presentOther: initial?.presentOther ?? "",
      notes: initial?.notes ?? "",
      report: initial?.report ?? "",
      inviteSend: !care && inviteSend,
      inviteEmail: party.contactEmail,
      inviteMessage,
      alert,
      notifyScheduled: !care,
    });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="event-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border border-[#1E2747] bg-[#111831] p-5"
        onClick={(click) => click.stopPropagation()}
      >
        <h2 id="event-modal-title" className="text-lg font-extrabold text-[#EEF0F8]">
          {initial?.id ? "Modifier le rendez-vous" : "Nouveau rendez-vous"}
        </h2>
        <div className="mt-4 space-y-3">
          <label className="block text-sm text-[#8F98B8]">
            Type
            <select className={`${field} mt-1`} value={type} onChange={(change) => setType(change.target.value as AgendaEventType)}>
              {AGENDA_EVENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {EVENT_TYPE_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
          {!care ? (
            <label className="block text-sm text-[#8F98B8]">
              Titre
              <input className={`${field} mt-1`} value={title} onChange={(change) => setTitle(change.target.value)} />
            </label>
          ) : (
            <p className="rounded-xl bg-[#0D1328] p-3 text-sm text-[#8F98B8]">
              Créneau Byound Care privé : seuls les horaires sont partagés. Le détail reste masqué.
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-3 text-sm text-[#8F98B8] sm:col-span-1">
              Date
              <input type="date" className={`${field} mt-1`} value={date} onChange={(change) => setDate(change.target.value)} />
            </label>
            {allDay ? null : (
              <>
                <label className="text-sm text-[#8F98B8]">
                  Début
                  <input type="time" className={`${field} mt-1`} value={startTime} onChange={(change) => setStartTime(change.target.value)} />
                </label>
                <label className="text-sm text-[#8F98B8]">
                  Fin
                  <input type="time" className={`${field} mt-1`} value={endTime} onChange={(change) => setEndTime(change.target.value)} />
                </label>
              </>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-[#EEF0F8]">
            <input type="checkbox" checked={allDay} onChange={(change) => setAllDay(change.target.checked)} />
            Journée entière
          </label>
          {!care ? (
            <>
              <fieldset>
                <legend className="text-sm text-[#8F98B8]">Participants</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {members.map((member) => {
                    const on = participantIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() =>
                          setParticipantIds((current) => (on ? current.filter((id) => id !== member.id) : [...current, member.id]))
                        }
                        className="rounded-full border px-3 py-1 text-sm"
                        style={{ borderColor: on ? member.color : "#1E2747", color: "#EEF0F8" }}
                      >
                        {member.firstName}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <label className="block text-sm text-[#8F98B8]">
                Lieu
                <select className={`${field} mt-1`} value={locationType ?? "visio"} onChange={(change) => setLocationType(change.target.value as typeof locationType)}>
                  {Object.entries(LOCATION_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <input className={field} placeholder="Libellé du lieu" value={locationLabel} onChange={(change) => setLocationLabel(change.target.value)} />
              {locationType === "visio" ? (
                <input className={field} placeholder="Lien visio" value={visioUrl} onChange={(change) => setVisioUrl(change.target.value)} />
              ) : null}
              <AgendaOrgPicker
                value={party}
                onChange={setParty}
                invite={{
                  enabled: inviteSend,
                  message: inviteMessage,
                  onEnabled: setInviteSend,
                  onMessage: setInviteMessage,
                }}
              />
            </>
          ) : null}
          <label className="flex items-start gap-2 text-sm text-[#EEF0F8]">
            <input type="checkbox" className="mt-1" checked={alert} onChange={(change) => setAlert(change.target.checked)} />
            Recevoir un message d’alerte
          </label>
          {alert ? (
            <p className="text-[12px] text-[#8F98B8]">Un mail et une notification la veille et le jour du rendez-vous, pour les participants cochés.</p>
          ) : null}
        </div>
        {error ? <p className="mt-4 text-sm text-[#FF6B7D]">{error}</p> : null}
        <div className="mt-5 flex items-center justify-between gap-2">
          {initial?.id && onDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!window.confirm("Supprimer ce rendez-vous ?")) return;
                setBusy(true);
                void onDelete().finally(() => setBusy(false));
              }}
              className="rounded-full px-3 py-2 text-sm font-semibold text-[#FF6B7D]"
            >
              Supprimer
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-full px-3 py-2 text-sm text-[#8F98B8]">
              Annuler
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070C1C]"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
