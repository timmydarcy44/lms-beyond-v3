"use client";

import { useEffect, useMemo, useState } from "react";
import { eventDisplayTitle } from "@/lib/control/agenda/privacy";
import { formatDayHeading, formatWhenRange, monthGridKeys, parisDateKey, parisMinutes, parisWallToUtcIso } from "@/lib/control/agenda/dates";
import { layoutOverlaps } from "@/lib/control/agenda/layout";
import type { AgendaAction, AgendaEvent, AgendaMember } from "@/lib/control/agenda/types";
import { EventCard } from "@/components/control/agenda/EventCard";
import { eventFill, eventTint } from "@/lib/control/agenda/members";

const START = 8 * 60;
const END = 19 * 60;
const PX = 1.15;

function nowParts() {
  const iso = new Date().toISOString();
  return { key: parisDateKey(iso), minutes: parisMinutes(iso) };
}

export function WeekCalendar({
  view,
  dayKeys,
  dateKey,
  todayKey,
  events,
  actions = [],
  members,
  selectedId,
  weekend,
  onWeekend,
  onOpen,
  onOpenAction,
  onSlot,
  onMove,
}: {
  view: "day" | "week" | "month" | "list";
  dayKeys: string[];
  dateKey?: string;
  todayKey: string;
  events: AgendaEvent[];
  actions?: AgendaAction[];
  members: AgendaMember[];
  selectedId?: string;
  weekend: boolean;
  onWeekend: () => void;
  onOpen: (event: AgendaEvent, rect: DOMRect) => void;
  onOpenAction?: (action: AgendaAction) => void;
  onSlot: (startsAt: string, endsAt: string) => void;
  onMove: (id: string, startsAt: string, endsAt: string) => void;
}) {
  const [now, setNow] = useState(nowParts);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(nowParts()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (view === "month") {
    const keys = monthGridKeys(dateKey || dayKeys.find((key) => key.slice(0, 7) === todayKey.slice(0, 7)) || todayKey);
    return (
      <div className="rounded-2xl border border-[#1E2747] bg-[#111831] p-3">
        <div className="grid grid-cols-7 gap-1">
          {keys.map((key) => {
            const dayEvents = events.filter((event) => parisDateKey(event.startsAt) === key);
            const dayActions = actions.filter((action) => action.status === "a_faire" && action.dueDate === key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSlot(parisWallToUtcIso(key, 9, 0), parisWallToUtcIso(key, 10, 0))}
                className="min-h-[88px] rounded-xl border border-[#1E2747] bg-[#0D1328] p-1.5 text-left"
              >
                <span
                  className="inline-grid h-6 w-6 place-items-center rounded-full text-xs font-bold"
                  style={{ background: key === todayKey ? "#6E5BFF" : "transparent", color: "#EEF0F8" }}
                >
                  {Number(key.slice(8))}
                </span>
                <div className="mt-1 space-y-0.5">
                  {[
                    ...dayEvents.map((event) => ({ id: event.id, label: eventDisplayTitle(event), color: eventTint(event, members), onClick: (rect: DOMRect) => onOpen(event, rect) })),
                    ...dayActions.map((action) => ({
                      id: action.id,
                      label: `☐ ${action.title}`,
                      color: members.find((member) => member.id === action.assigneeIds[0])?.color ?? "#5EA2FF",
                      onClick: (_rect?: DOMRect) => onOpenAction?.(action),
                    })),
                  ]
                    .slice(0, 3)
                    .map((item) => (
                    <span
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={(click) => {
                        click.stopPropagation();
                        item.onClick(click.currentTarget.getBoundingClientRect());
                      }}
                      onKeyDown={(keyboard) => {
                        if (keyboard.key !== "Enter" && keyboard.key !== " ") return;
                        keyboard.preventDefault();
                        keyboard.stopPropagation();
                        item.onClick(keyboard.currentTarget.getBoundingClientRect());
                      }}
                      className="block truncate text-left text-[11px]"
                      style={{ color: item.color }}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (view === "list") {
    const groups = dayKeys.map((key) => ({
      key,
      events: events.filter((event) => parisDateKey(event.startsAt) === key).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      actions: actions.filter((action) => action.status === "a_faire" && action.dueDate === key),
    }));
    return (
      <div className="space-y-4 rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
        {groups.every((group) => !group.events.length && !group.actions.length) ? (
          <EmptyWeek onNew={() => onSlot(parisWallToUtcIso(todayKey, 9, 0), parisWallToUtcIso(todayKey, 10, 0))} />
        ) : (
          groups.map((group) =>
            group.events.length || group.actions.length ? (
              <section key={group.key}>
                <h3 className="mb-2 text-sm font-bold text-[#8F98B8]">
                  {new Date(`${group.key}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                </h3>
                <div className="space-y-2">
                  {group.events.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={(click) => onOpen(event, click.currentTarget.getBoundingClientRect())}
                      className="flex w-full flex-col gap-0.5 rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-left"
                      style={{ borderLeft: `4px solid ${eventTint(event, members)}` }}
                    >
                      <span className="text-sm font-semibold text-[#EEF0F8]">{eventDisplayTitle(event)}</span>
                      <span className="text-xs text-[#8F98B8]">{formatWhenRange(event.startsAt, event.endsAt, event.allDay)}</span>
                      {event.locationLabel || event.visioUrl ? (
                        <span className="truncate text-xs text-[#8F98B8]">{event.locationLabel || event.visioUrl}</span>
                      ) : null}
                    </button>
                  ))}
                  {group.actions.map((action) => {
                    const color = members.find((member) => member.id === action.assigneeIds[0])?.color ?? "#5EA2FF";
                    return (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => onOpenAction?.(action)}
                        className="flex w-full flex-col gap-0.5 rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-left"
                        style={{ borderLeft: `4px solid ${color}` }}
                      >
                        <span className="text-sm font-semibold text-[#EEF0F8]">☐ {action.title}</span>
                        <span className="text-xs text-[#8F98B8]">{[action.channelLabel, action.withLabel].filter(Boolean).join(" · ")}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null,
          )
        )}
      </div>
    );
  }

  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, index) => 8 + index);
  const height = (END - START) * PX;

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#1E2747] bg-[#111831]">
      <div className="flex items-center justify-between px-3 py-2 text-[12px] text-[#8F98B8]">
        <span>8h – 19h · pas de 30 min</span>
        <button type="button" onClick={onWeekend} className="rounded-full border border-[#1E2747] px-2 py-1">
          {weekend ? "Masquer le week-end" : "Afficher le week-end"}
        </button>
      </div>
      {events.length === 0 && actions.every((action) => action.status !== "a_faire") ? (
        <EmptyWeek onNew={() => onSlot(parisWallToUtcIso(todayKey, 9, 0), parisWallToUtcIso(todayKey, 10, 0))} />
      ) : null}
      <div
        className="grid"
        style={{ gridTemplateColumns: `52px repeat(${dayKeys.length}, minmax(120px, 1fr))` }}
        tabIndex={0}
        onKeyDown={(keyboard) => {
          if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(keyboard.key)) return;
          keyboard.preventDefault();
          const ordered = [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
          if (!ordered.length) return;
          const index = Math.max(0, ordered.findIndex((event) => event.id === selectedId));
          const next =
            keyboard.key === "ArrowRight" || keyboard.key === "ArrowDown"
              ? ordered[(index + 1) % ordered.length]
              : ordered[(index - 1 + ordered.length) % ordered.length];
          const node = document.querySelector(`[data-event="${next.id}"]`);
          (node as HTMLButtonElement | null)?.focus();
        }}
      >
        <div />
        {dayKeys.map((key) => {
          const heading = formatDayHeading(key);
          const today = key === todayKey;
          return (
            <div key={key} className="border-l border-[#1E2747] px-2 py-2 text-center" style={{ background: today ? "#6E5BFF14" : undefined }}>
              <p className="text-[11px] uppercase text-[#8F98B8]">{heading.weekday}</p>
              <span
                className="mt-1 inline-grid h-8 w-8 place-items-center rounded-full text-sm font-extrabold"
                style={{ background: today ? "#6E5BFF" : "transparent", color: "#EEF0F8" }}
              >
                {heading.day}
              </span>
            </div>
          );
        })}
        <div className="px-1 py-2 text-[10px] uppercase text-[#8F98B8]">Journée / actions</div>
        {dayKeys.map((key) => {
          const dayAllDay = events.filter((event) => event.allDay && parisDateKey(event.startsAt) === key);
          const dayActions = actions.filter((action) => action.status === "a_faire" && action.dueDate === key);
          return (
            <div key={`allday-${key}`} className="min-h-[44px] space-y-1 border-l border-[#1E2747] p-1">
              {dayAllDay.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  data-event={event.id}
                  onClick={(click) => onOpen(event, click.currentTarget.getBoundingClientRect())}
                  className="w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-semibold text-[#EEF0F8]"
                  style={{
                    background: eventFill(eventTint(event, members), true),
                    borderLeft: `4px solid ${eventTint(event, members)}`,
                    opacity: event.isExternal ? 0.88 : 1,
                  }}
                >
                  {event.isExternal ? "↗ " : ""}
                  {eventDisplayTitle(event)}
                </button>
              ))}
              {dayActions.map((action) => {
                const color = members.find((member) => member.id === action.assigneeIds[0])?.color ?? "#5EA2FF";
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => onOpenAction?.(action)}
                    className="w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-semibold text-[#EEF0F8]"
                    style={{ background: eventFill(color), borderLeft: `4px solid ${color}` }}
                    title={[action.channelLabel, action.withLabel, action.title].filter(Boolean).join(" · ")}
                  >
                    ☐ {action.title}
                  </button>
                );
              })}
            </div>
          );
        })}
        <div className="relative" style={{ height }}>
          {hours.map((hour) => (
            <div key={hour} className="absolute right-1 text-[11px] text-[#8F98B8]" style={{ top: (hour * 60 - START) * PX - 8 }}>
              {hour}:00
            </div>
          ))}
        </div>
        {dayKeys.map((key) => (
          <DayColumn
            key={key}
            dateKey={key}
            today={key === todayKey}
            now={now}
            height={height}
            events={events.filter((event) => !event.allDay && parisDateKey(event.startsAt) === key)}
            members={members}
            selectedId={selectedId}
            onOpen={onOpen}
            onSlot={onSlot}
            onMove={onMove}
          />
        ))}
      </div>
    </div>
  );
}

function EmptyWeek({ onNew }: { onNew: () => void }) {
  return (
    <div className="grid place-items-center py-16 text-center">
      <p className="text-sm text-[#8F98B8]">Aucun rendez-vous cette semaine</p>
      <button type="button" onClick={onNew} className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070C1C]">
        + Rendez-vous
      </button>
    </div>
  );
}

function DayColumn({
  dateKey,
  today,
  now,
  height,
  events,
  members,
  selectedId,
  onOpen,
  onSlot,
  onMove,
}: {
  dateKey: string;
  today: boolean;
  now: { key: string; minutes: number };
  height: number;
  events: AgendaEvent[];
  members: AgendaMember[];
  selectedId?: string;
  onOpen: (event: AgendaEvent, rect: DOMRect) => void;
  onSlot: (startsAt: string, endsAt: string) => void;
  onMove: (id: string, startsAt: string, endsAt: string) => void;
}) {
  const laid = useMemo(
    () =>
      layoutOverlaps(
        events
          .map((event) => {
            const startMin = Math.max(START, parisMinutes(event.startsAt));
            const endMin = Math.min(END, Math.max(parisMinutes(event.endsAt), parisMinutes(event.startsAt) + 30));
            return { ...event, startMin, endMin };
          })
          .filter((event) => event.endMin > event.startMin),
      ),
    [events],
  );
  const nowTop = today && now.key === dateKey && now.minutes >= START && now.minutes <= END ? (now.minutes - START) * PX : null;

  function minutesFromY(clientY: number, rect: DOMRect) {
    const y = clientY - rect.top;
    const raw = START + y / PX;
    return Math.round(raw / 30) * 30;
  }

  return (
    <div
      className="relative border-l border-[#1E2747]"
      style={{ height, background: today ? "#6E5BFF0d" : undefined }}
      onClick={(click) => {
        if ((click.target as HTMLElement).closest("button")) return;
        const rect = click.currentTarget.getBoundingClientRect();
        const start = Math.min(END - 30, Math.max(START, minutesFromY(click.clientY, rect)));
        onSlot(parisWallToUtcIso(dateKey, Math.floor(start / 60), start % 60), parisWallToUtcIso(dateKey, Math.floor((start + 30) / 60), (start + 30) % 60));
      }}
    >
      {Array.from({ length: (END - START) / 30 }, (_, index) => (
        <div
          key={index}
          className="absolute inset-x-0 border-t"
          style={{ top: index * 30 * PX, borderColor: index % 2 === 0 ? "#1E2747" : "#1E274755" }}
        />
      ))}
      {nowTop != null ? (
        <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: nowTop }}>
          <span className="absolute -left-1 -top-1.5 h-3 w-3 rounded-full bg-[#FF6B7D]" />
          <div className="h-px bg-[#FF6B7D]" />
        </div>
      ) : null}
      {laid.map((item) => {
        const top = (item.startMin - START) * PX;
        const heightPx = Math.max(28, (item.endMin - item.startMin) * PX);
        const width = `calc(${100 / item.colCount}% - 4px)`;
        const left = `calc(${(item.col * 100) / item.colCount}% + 2px)`;
        return (
          <EventCard
            key={item.id}
            event={item}
            members={members}
            selected={selectedId === item.id}
            style={{ top, height: heightPx, width, left }}
            onOpen={(rect) => onOpen(item, rect)}
            onPointerDown={(pointer) => {
              if (item.isExternal) return;
              if ((pointer.target as HTMLElement).className.includes("cursor-ns-resize")) return;
              const originY = pointer.clientY;
              const originStart = item.startMin;
              const duration = item.endMin - item.startMin;
              const button = pointer.currentTarget;
              const move = (ev: PointerEvent) => {
                if (Math.abs(ev.clientY - originY) < 6) return;
                button.dataset.skipClick = "1";
                const delta = Math.round((ev.clientY - originY) / (30 * PX)) * 30;
                const next = Math.min(END - duration, Math.max(START, originStart + delta));
                button.dataset.preview = String(next);
              };
              const up = (ev: PointerEvent) => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
                const delta = Math.round((ev.clientY - originY) / (30 * PX)) * 30;
                if (Math.abs(ev.clientY - originY) < 6) return;
                button.dataset.skipClick = "1";
                const next = Math.min(END - duration, Math.max(START, originStart + delta));
                onMove(
                  item.id,
                  parisWallToUtcIso(dateKey, Math.floor(next / 60), next % 60),
                  parisWallToUtcIso(dateKey, Math.floor((next + duration) / 60), (next + duration) % 60),
                );
              };
              window.addEventListener("pointermove", move);
              window.addEventListener("pointerup", up);
            }}
            onResizeDown={(pointer) => {
              if (item.isExternal) return;
              pointer.stopPropagation();
              const originY = pointer.clientY;
              const originEnd = item.endMin;
              const up = (ev: PointerEvent) => {
                window.removeEventListener("pointerup", up);
                const delta = Math.round((ev.clientY - originY) / (30 * PX)) * 30;
                const nextEnd = Math.min(END, Math.max(item.startMin + 30, originEnd + delta));
                onMove(
                  item.id,
                  item.startsAt,
                  parisWallToUtcIso(dateKey, Math.floor(nextEnd / 60), nextEnd % 60),
                );
              };
              window.addEventListener("pointerup", up);
            }}
          />
        );
      })}
    </div>
  );
}
