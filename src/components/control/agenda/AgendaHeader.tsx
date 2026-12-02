"use client";

import type { AgendaMember } from "@/lib/control/agenda/types";
import { AGENDA_COLORS } from "@/lib/control/agenda/types";

const VIEWS = [
  { id: "day", label: "Jour" },
  { id: "week", label: "Semaine" },
  { id: "month", label: "Mois" },
  { id: "list", label: "Liste" },
] as const;

export function AgendaHeader({
  members,
  selectedIds,
  onToggleMember,
  onNewAction,
  onNewEvent,
  onOpenConnected,
  periodLabel,
  view,
  onView,
  onPrev,
  onNext,
  onToday,
}: {
  members: AgendaMember[];
  selectedIds: string[];
  onToggleMember: (id: string) => void;
  onNewAction: () => void;
  onNewEvent: () => void;
  onOpenConnected: () => void;
  periodLabel: string;
  view: string;
  onView: (id: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-[#EEF0F8]">Agenda de l’équipe</h1>
          <p className="mt-1 text-sm text-[#8F98B8]">Rendez-vous et actions de Jérôme, Jessica et Timmy</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {members.map((member) => {
            const on = selectedIds.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onToggleMember(member.id)}
                className="flex items-center gap-2 rounded-full border px-2 py-1 text-sm font-semibold"
                style={{
                  borderColor: on ? member.color : "#1E2747",
                  background: on ? `${member.color}22` : "#0D1328",
                  color: "#EEF0F8",
                }}
                aria-pressed={on}
              >
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold text-[#070C1C]"
                  style={{ background: member.color }}
                >
                  {member.initials}
                </span>
                {member.firstName}
                {on ? <span className="text-xs" style={{ color: member.color }}>✓</span> : null}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenConnected}
            className="grid h-9 w-9 place-items-center rounded-full border border-[#3A4670] text-[#EEF0F8]"
            aria-label="Agendas connectés"
            title="Agendas connectés"
          >
            ⚙
          </button>
          <button
            type="button"
            onClick={onNewAction}
            className="rounded-full border border-[#3A4670] px-3 py-2 text-sm font-semibold text-[#EEF0F8]"
          >
            + Action
          </button>
          <button
            type="button"
            onClick={onNewEvent}
            className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#070C1C]"
          >
            + Rendez-vous
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onPrev} className="grid h-9 w-9 place-items-center rounded-full border border-[#1E2747] text-[#EEF0F8]" aria-label="Période précédente">
            ‹
          </button>
          <button type="button" onClick={onNext} className="grid h-9 w-9 place-items-center rounded-full border border-[#1E2747] text-[#EEF0F8]" aria-label="Période suivante">
            ›
          </button>
          <button type="button" onClick={onToday} className="rounded-full border border-[#1E2747] px-3 py-1.5 text-sm font-semibold text-[#EEF0F8]">
            Aujourd’hui
          </button>
          <p className="text-sm font-semibold text-[#EEF0F8]">{periodLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#8F98B8]">
          {members.map((member) => (
            <span key={member.id} className="flex items-center gap-1.5 font-semibold" style={{ color: member.color }}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: member.color }} />
              {member.firstName}
            </span>
          ))}
          <span className="flex items-center gap-1.5 font-semibold" style={{ color: AGENDA_COLORS.team }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: AGENDA_COLORS.team }} />
            Équipe
          </span>
          <div className="flex rounded-full border border-[#1E2747] bg-[#0D1328] p-1">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onView(item.id)}
                className="rounded-full px-3 py-1 text-sm font-semibold"
                style={{ background: view === item.id ? "#fff" : "transparent", color: view === item.id ? "#070C1C" : "#8F98B8" }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
