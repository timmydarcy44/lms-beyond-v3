"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { EVENT_TYPE_CHIP, LOCATION_LABELS } from "@/lib/control/agenda/labels";
import { eventDisplayTitle } from "@/lib/control/agenda/privacy";
import { formatWhenRange } from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaEvent, AgendaMember } from "@/lib/control/agenda/types";
import { MemberAvatars } from "@/components/control/agenda/avatars";

const field =
  "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

export type AgendaBriefPayload = {
  notes: string;
  report: string;
  objective: string;
  needs: string;
  nextStep: string;
  presentIds: string[];
  presentOther: string;
};

export function EventPopover({
  event,
  members,
  actions,
  onClose,
  onEdit,
  onCopyToAgenda,
  onToggleAction,
  onAddAction,
  onSaveNotes,
}: {
  event: AgendaEvent;
  members: AgendaMember[];
  actions: AgendaAction[];
  onClose: () => void;
  onEdit: () => void;
  onCopyToAgenda?: () => void;
  onToggleAction: (id: string, status: "a_faire" | "fait") => void;
  onAddAction: () => void;
  onSaveNotes: (payload: AgendaBriefPayload) => Promise<void>;
}) {
  const [notes, setNotes] = useState(event.notes);
  const [report, setReport] = useState(event.report);
  const [objective, setObjective] = useState(event.objective);
  const [needs, setNeeds] = useState(event.needs);
  const [nextStep, setNextStep] = useState(event.nextStep);
  const [presentIds, setPresentIds] = useState<string[]>(
    event.presentIds.length ? event.presentIds : event.participantIds,
  );
  const [presentOther, setPresentOther] = useState(event.presentOther || event.contactName);
  const [busy, setBusy] = useState<"save" | "generate" | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setNotes(event.notes);
    setReport(event.report);
    setObjective(event.objective);
    setNeeds(event.needs);
    setNextStep(event.nextStep);
    setPresentIds(event.presentIds.length ? event.presentIds : event.participantIds);
    setPresentOther(event.presentOther || event.contactName);
    setMessage("");
  }, [event.id]);

  useEffect(() => {
    const onKey = (keyboard: KeyboardEvent) => {
      if (keyboard.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const people = event.participantIds.map((id) => members.find((member) => member.id === id)).filter(Boolean) as AgendaMember[];
  const linked = actions.filter((action) => action.sourceEventId === event.id);
  const masked = event.isPrivateMasked;
  const external = event.isExternal === true;
  const canEdit = !masked && !external;
  const place =
    event.visioUrl && event.locationLabel
      ? `${event.locationLabel} · visio`
      : event.locationLabel || (event.visioUrl ? "Visio" : event.locationType ? LOCATION_LABELS[event.locationType] : "");
  const besoinHref = event.organizationId ? `/super/organisations/${event.organizationId}?tab=besoins` : "";

  function presentLabel() {
    const names = members.filter((member) => presentIds.includes(member.id)).map((member) => member.fullName || member.firstName);
    return [...names, presentOther.trim()].filter(Boolean).join(", ");
  }

  function brief(): AgendaBriefPayload {
    return { notes, report, objective, needs, nextStep, presentIds, presentOther };
  }

  async function save() {
    setBusy("save");
    setMessage("");
    try {
      await onSaveNotes(brief());
      setMessage("Enregistré.");
    } catch {
      setMessage("Enregistrement impossible.");
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    setBusy("generate");
    setMessage("");
    try {
      const response = await fetch(`/api/super/agenda/${event.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...brief(), presentLabel: presentLabel() }),
      });
      const json = (await response.json().catch(() => ({}))) as { report?: string; error?: string };
      if (!response.ok || !json.report) {
        setMessage(json.error || "Génération impossible.");
        return;
      }
      setReport(json.report);
      setMessage("CR généré — enregistrez pour le conserver.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={eventDisplayTitle(event)}
        onClick={(click) => click.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl border border-[#1E2747] bg-[#111831] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-[#6E5BFF]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#C4BAFF]">
            {external ? "Importé" : EVENT_TYPE_CHIP[event.type]}
          </span>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-[#8F98B8]" aria-label="Fermer">
            ×
          </button>
        </div>
        <h2 className="mt-2 text-lg font-extrabold text-[#EEF0F8]">{eventDisplayTitle(event)}</h2>
        {external ? (
          <p className="mt-1 text-[12px] text-[#8F98B8]">
            Importé depuis {event.externalFeedLabel || "un agenda"}
            {masked ? " · plage occupée (titre et lieu masqués)" : " · lecture seule sur Google"}
          </p>
        ) : null}
        <dl className="mt-3 space-y-1.5 text-sm">
          <Row label="Quand" value={formatWhenRange(event.startsAt, event.endsAt, event.allDay)} />
          {!masked ? (
            <Row
              label="Où"
              value={
                event.visioUrl ? (
                  <span>
                    {place || "Visio"}
                    {" · "}
                    <a href={event.visioUrl} className="text-[#8B7BFF] underline" target="_blank" rel="noreferrer">
                      Ouvrir le lien
                    </a>
                  </span>
                ) : (
                  place || "—"
                )
              }
            />
          ) : (
            <Row label="Où" value="—" />
          )}
          <Row
            label="Équipe"
            value={
              <span className="inline-flex items-center gap-2">
                <MemberAvatars ids={event.participantIds} members={members} />
                {people.map((member) => member.firstName).join(", ") || "—"}
              </span>
            }
          />
          {!masked && !external ? (
            <Row
              label="Avec"
              value={
                <span>
                  {[event.contactName, event.contactRole].filter(Boolean).join(" · ") || "—"}
                  {event.organizationName ? (
                    <>
                      {" · "}
                      {event.organizationId ? (
                        <Link href={`/super/organisations/${event.organizationId}`} className="text-[#8B7BFF] underline">
                          {event.organizationName}
                        </Link>
                      ) : (
                        event.organizationName
                      )}
                    </>
                  ) : null}
                </span>
              }
            />
          ) : null}
        </dl>

        <div className="mt-4 flex flex-wrap gap-2">
          {canEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="rounded-full border border-[#3A4670] px-3 py-2 text-sm font-semibold text-[#EEF0F8]"
            >
              Modifier
            </button>
          ) : null}
          {canEdit ? (
            besoinHref ? (
              <Link href={besoinHref} className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]">
                Analyse du besoin
              </Link>
            ) : (
              <button
                type="button"
                onClick={onEdit}
                className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]"
              >
                Analyse du besoin
              </button>
            )
          ) : null}
          {external && onCopyToAgenda ? (
            <button
              type="button"
              onClick={onCopyToAgenda}
              className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]"
            >
              Copier dans l’agenda Byound
            </button>
          ) : null}
        </div>
        {canEdit && !besoinHref ? (
          <p className="mt-2 text-[12px] text-[#8F98B8]">Liez une organisation (Modifier) pour ouvrir une analyse du besoin.</p>
        ) : null}

        {canEdit ? (
          <div className="mt-4 space-y-3">
            <label className="block text-sm text-[#8F98B8]">
              Prochaine étape
              <input
                value={nextStep}
                onChange={(change) => setNextStep(change.target.value)}
                placeholder="Appel de suivi, envoi de proposition, relance…"
                className={`${field} mt-1`}
              />
            </label>
            <label className="block text-sm text-[#8F98B8]">
              Objectifs
              <textarea
                value={objective}
                onChange={(change) => setObjective(change.target.value)}
                rows={2}
                placeholder="Pourquoi ce rendez-vous ? Qu’est-ce qu’on voulait en sortir ?"
                className={`${field} mt-1`}
              />
            </label>
            <label className="block text-sm text-[#8F98B8]">
              Besoins
              <textarea
                value={needs}
                onChange={(change) => setNeeds(change.target.value)}
                rows={2}
                placeholder="Besoins exprimés, contraintes, public, délais…"
                className={`${field} mt-1`}
              />
            </label>
            <fieldset>
              <legend className="text-sm text-[#8F98B8]">Qui était présent</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {members.map((member) => {
                  const on = presentIds.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() =>
                        setPresentIds((current) => (on ? current.filter((id) => id !== member.id) : [...current, member.id]))
                      }
                      className="rounded-full border px-3 py-1 text-sm"
                      style={{ borderColor: on ? member.color : "#1E2747", color: "#EEF0F8" }}
                    >
                      {member.firstName}
                    </button>
                  );
                })}
              </div>
              <input
                value={presentOther}
                onChange={(change) => setPresentOther(change.target.value)}
                placeholder="Autres présents (client, prescripteur…)"
                className={`${field} mt-2`}
              />
            </fieldset>
            <label className="block text-sm text-[#8F98B8]">
              Notes
              <textarea
                value={notes}
                onChange={(change) => setNotes(change.target.value)}
                rows={4}
                placeholder="Points en vrac pendant l’échange…"
                className={`${field} mt-1 min-h-[96px]`}
              />
            </label>
            <label className="block text-sm text-[#8F98B8]">
              Compte rendu
              <textarea
                value={report}
                onChange={(change) => setReport(change.target.value)}
                rows={7}
                placeholder="Brouillon libre, même désordonné. « Générer un CR » le met au propre."
                className={`${field} mt-1 min-h-[140px]`}
              />
            </label>
            {message ? <p className="text-[12px] text-[#C4BAFF]">{message}</p> : null}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void generate()}
                className="rounded-full border border-[#3A4670] px-3 py-2 text-sm font-semibold text-[#EEF0F8] disabled:opacity-50"
              >
                {busy === "generate" ? "Génération…" : "Générer un CR"}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void save()}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070C1C] disabled:opacity-50"
              >
                {busy === "save" ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        ) : null}

        {!masked && !external ? (
          <div className="mt-4 rounded-xl border border-[#1E2747] bg-[#0D1328] p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#8F98B8]">Actions liées</p>
            <ul className="mt-2 space-y-1.5">
              {linked.map((action) => (
                <li key={action.id} className="flex items-center gap-2 text-sm text-[#EEF0F8]">
                  <input
                    type="checkbox"
                    checked={action.status === "fait"}
                    onChange={() => onToggleAction(action.id, action.status === "fait" ? "a_faire" : "fait")}
                  />
                  <span className={action.status === "fait" ? "text-[#6BE39B] line-through" : ""}>{action.title}</span>
                  <span className="ml-auto">
                    <MemberAvatars ids={action.assigneeIds} members={members} size={16} />
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={onAddAction} className="mt-2 text-sm font-semibold text-[#8B7BFF]">
              + Ajouter une action
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] gap-2">
      <dt className="text-[#8F98B8]">{label}</dt>
      <dd className="whitespace-pre-wrap text-[#EEF0F8]">{value}</dd>
    </div>
  );
}
