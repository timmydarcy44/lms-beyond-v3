"use client";

import { useEffect, useState } from "react";
import { EVENT_TYPE_LABELS, LOCATION_LABELS } from "@/lib/control/agenda/labels";
import { parisMinutes, parisWallToUtcIso, agendaTodayKey } from "@/lib/control/agenda/dates";
import { parisDateKey } from "@/lib/care/working-days";
import { AGENDA_EVENT_TYPES, type AgendaEvent, type AgendaEventType, type AgendaMember } from "@/lib/control/agenda/types";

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
}: {
  members: AgendaMember[];
  viewerId: string;
  initial?: Partial<AgendaEvent> & { startsAt?: string; endsAt?: string };
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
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
  const [organizationId, setOrganizationId] = useState(initial?.organizationId ?? "");
  const [organizationName, setOrganizationName] = useState(initial?.organizationName ?? "");
  const [orgQuery, setOrgQuery] = useState("");
  const [orgHits, setOrgHits] = useState<Array<{ id: string; name: string }>>([]);
  const [contactName, setContactName] = useState(initial?.contactName ?? "");
  const [contactRole, setContactRole] = useState(initial?.contactRole ?? "");
  const [objective, setObjective] = useState(initial?.objective ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [allDay, setAllDay] = useState(initial?.allDay === true);
  const [busy, setBusy] = useState(false);
  const care = type === "care_prive";

  useEffect(() => {
    const q = orgQuery.trim();
    if (q.length < 2) {
      setOrgHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetch(`/api/super/agenda/orgs?q=${encodeURIComponent(q)}`)
        .then((response) => (response.ok ? response.json() : { items: [] }))
        .then((json: { items?: Array<{ id: string; name: string }> }) => setOrgHits(json.items ?? []));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [orgQuery]);

  async function save() {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    setBusy(true);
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
      organizationId: care ? null : organizationId || null,
      contactName: care ? "" : contactName,
      contactRole: care ? "" : contactRole,
      objective: care ? "" : objective,
      notes: care ? "" : notes,
    });
    setBusy(false);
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
              <label className="block text-sm text-[#8F98B8]">
                Organisation
                <input
                  className={`${field} mt-1`}
                  value={orgQuery || organizationName}
                  onChange={(change) => {
                    setOrgQuery(change.target.value);
                    setOrganizationName(change.target.value);
                    setOrganizationId("");
                  }}
                />
              </label>
              {orgHits.length ? (
                <ul className="rounded-xl border border-[#1E2747] bg-[#0D1328]">
                  {orgHits.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm text-[#EEF0F8]"
                        onClick={() => {
                          setOrganizationId(hit.id);
                          setOrganizationName(hit.name);
                          setOrgQuery("");
                          setOrgHits([]);
                        }}
                      >
                        {hit.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <input className={field} placeholder="Contact" value={contactName} onChange={(change) => setContactName(change.target.value)} />
              <input className={field} placeholder="Fonction" value={contactRole} onChange={(change) => setContactRole(change.target.value)} />
              <textarea className={field} placeholder="Objectif" value={objective} onChange={(change) => setObjective(change.target.value)} rows={3} />
              <textarea className={field} placeholder="Notes" value={notes} onChange={(change) => setNotes(change.target.value)} rows={3} />
            </>
          ) : null}
        </div>
        <div className="mt-5 flex justify-end gap-2">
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
  );
}
