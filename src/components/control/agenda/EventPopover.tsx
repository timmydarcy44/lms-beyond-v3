"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { EVENT_TYPE_CHIP, LOCATION_LABELS } from "@/lib/control/agenda/labels";
import { eventDisplayTitle } from "@/lib/control/agenda/privacy";
import { formatWhenRange } from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaEvent, AgendaMember } from "@/lib/control/agenda/types";
import { MemberAvatars } from "@/components/control/agenda/avatars";

export function EventPopover({
  event,
  members,
  actions,
  anchor,
  onClose,
  onEdit,
  onCopyToAgenda,
  onToggleAction,
  onAddAction,
  onSaveReport,
}: {
  event: AgendaEvent;
  members: AgendaMember[];
  actions: AgendaAction[];
  anchor: DOMRect;
  onClose: () => void;
  onEdit: () => void;
  onCopyToAgenda?: () => void;
  onToggleAction: (id: string, status: "a_faire" | "fait") => void;
  onAddAction: () => void;
  onSaveReport: (report: string, linesAsActions: string[]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState(event.report);
  const placeLeft = anchor.left + anchor.width / 2 > (typeof window === "undefined" ? 800 : window.innerWidth / 2);
  const top = Math.min(Math.max(12, anchor.top - 20), (typeof window === "undefined" ? 600 : window.innerHeight) - 40);
  const left = placeLeft ? Math.max(12, anchor.left - 380) : Math.min(anchor.right + 12, (typeof window === "undefined" ? 1200 : window.innerWidth) - 372);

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

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-label={eventDisplayTitle(event)}
        onClick={(click) => click.stopPropagation()}
        className="absolute max-h-[min(88vh,640px)] w-[360px] overflow-auto rounded-2xl border border-[#1E2747] bg-[#111831] p-4 shadow-2xl"
        style={{ top, left }}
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
          <Row label="Titre" value={eventDisplayTitle(event)} />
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
            label="Qui"
            value={
              <span className="inline-flex items-center gap-2">
                <MemberAvatars ids={event.participantIds} members={members} />
                {people.map((member) => member.firstName).join(", ") || "—"}
              </span>
            }
          />
          {!masked && !external ? (
            <>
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
              <Row label="Objectif" value={event.objective || "—"} />
              {event.notes ? <Row label="Notes" value={event.notes} /> : null}
            </>
          ) : null}
        </dl>
        {canEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="mt-4 w-full rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]"
          >
            Modifier le rendez-vous
          </button>
        ) : null}
        {external && onCopyToAgenda ? (
          <button
            type="button"
            onClick={onCopyToAgenda}
            className="mt-4 w-full rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]"
          >
            Copier dans l’agenda Byound
          </button>
        ) : null}
        {!masked && !external ? (
          <div className="mt-3 rounded-xl border border-[#1E2747] bg-[#0D1328] p-3">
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
        {reportOpen && !masked && !external ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={report}
              onChange={(change) => setReport(change.target.value)}
              rows={5}
              className="w-full rounded-xl border border-[#1E2747] bg-[#0D1328] p-2 text-sm text-[#EEF0F8]"
            />
            <button
              type="button"
              onClick={() => onSaveReport(report, report.split("\n").map((line) => line.trim()).filter(Boolean))}
              className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#070C1C]"
            >
              Enregistrer et créer des actions
            </button>
          </div>
        ) : null}
        {!masked && !external ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="rounded-full border border-[#3A4670] px-3 py-2 text-sm font-semibold text-[#EEF0F8]"
            >
              Rédiger le compte rendu
            </button>
            {event.organizationId ? (
              <Link
                href={`/super/organisations/${event.organizationId}`}
                className="rounded-full border border-[#3A4670] px-3 py-2 text-sm font-semibold text-[#EEF0F8]"
              >
                Fiche
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_1fr] gap-2">
      <dt className="text-[#8F98B8]">{label}</dt>
      <dd className="whitespace-pre-wrap text-[#EEF0F8]">{value}</dd>
    </div>
  );
}
