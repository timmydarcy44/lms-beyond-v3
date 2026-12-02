"use client";

import type { CSSProperties, PointerEvent } from "react";
import { eventDisplayTitle } from "@/lib/control/agenda/privacy";
import { eventTint } from "@/lib/control/agenda/members";
import { parisMinutes } from "@/lib/control/agenda/dates";
import type { AgendaEvent, AgendaMember } from "@/lib/control/agenda/types";
import { MemberAvatars } from "@/components/control/agenda/avatars";

function typeIcon(type: AgendaEvent["type"]) {
  if (type === "visio") return "▣";
  if (type === "formation") return "▤";
  if (type === "care_prive") return "♡";
  if (type === "evenement") return "✦";
  return "●";
}

export function EventCard({
  event,
  members,
  style,
  compact,
  selected,
  onOpen,
  onPointerDown,
  onResizeDown,
}: {
  event: AgendaEvent;
  members: AgendaMember[];
  style?: CSSProperties;
  compact?: boolean;
  selected?: boolean;
  onOpen: () => void;
  onPointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;
  onResizeDown?: (event: PointerEvent<HTMLSpanElement>) => void;
}) {
  const color = eventTint(event.participantIds, members);
  const start = parisMinutes(event.startsAt);
  const hours = Math.floor(start / 60);
  const mins = start % 60;
  const time = `${String(hours).padStart(2, "0")}h${mins ? String(mins).padStart(2, "0") : "00"}`;
  const privateSlot = event.type === "care_prive";
  const external = event.isExternal === true;
  const height = typeof style?.height === "number" ? style.height : Number.parseInt(String(style?.height ?? "0"), 10);
  return (
    <button
      type="button"
      data-event={event.id}
      onClick={onOpen}
      onPointerDown={external ? undefined : onPointerDown}
      onKeyDown={(keyboard) => {
        if (keyboard.key === "Enter" || keyboard.key === " ") {
          keyboard.preventDefault();
          onOpen();
        }
      }}
      className="absolute overflow-hidden rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
      style={{
        ...style,
        background: privateSlot
          ? `repeating-linear-gradient(135deg, ${color}2b, ${color}2b 6px, ${color}14 6px, ${color}14 12px)`
          : `${color}2b`,
        borderLeft: `3px solid ${color}`,
        boxShadow: selected ? `0 0 0 1px ${color}` : undefined,
        color: "#EEF0F8",
        opacity: external ? 0.72 : 1,
      }}
    >
      <div className="flex h-full flex-col px-1.5 py-1">
        <p className="text-[11px] font-extrabold leading-tight" style={{ color }}>
          {external ? "↗" : typeIcon(event.type)} {time}
        </p>
        <p className="text-[12px] font-semibold leading-tight text-[#EEF0F8]">{eventDisplayTitle(event)}</p>
        {!compact && height > 52 && event.locationLabel ? (
          <p className="truncate text-[11px] text-[#8F98B8]">{event.locationLabel}</p>
        ) : null}
        <div className="mt-auto">{height > 40 ? <MemberAvatars ids={event.participantIds} members={members} size={16} /> : null}</div>
      </div>
      {onResizeDown && !external ? (
        <span
          role="presentation"
          onPointerDown={onResizeDown}
          className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
        />
      ) : null}
    </button>
  );
}
