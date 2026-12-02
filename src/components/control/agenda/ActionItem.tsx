"use client";

import Link from "next/link";
import { dueLabel } from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaMember } from "@/lib/control/agenda/types";
import { MemberAvatars } from "@/components/control/agenda/avatars";

export function ActionItem({
  action,
  members,
  todayKey,
  pending,
  onToggle,
}: {
  action: AgendaAction;
  members: AgendaMember[];
  todayKey: string;
  pending?: boolean;
  onToggle: () => void;
}) {
  const late = action.status === "a_faire" && Boolean(action.dueDate) && action.dueDate < todayKey;
  const due = dueLabel(action.dueDate, todayKey);
  const dueColor = late ? "#FF6B7D" : due === "Aujourd’hui" ? "#F2CF6B" : "#8F98B8";
  return (
    <div
      className="rounded-xl border bg-[#0D1328] p-3"
      style={{ borderColor: late ? "#FF6B7D" : "#1E2747", opacity: pending ? 0.55 : 1 }}
    >
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={action.status === "fait" || pending}
          onChange={onToggle}
          className="mt-1"
          aria-label={`Marquer « ${action.title} »`}
        />
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold text-[#EEF0F8] ${action.status === "fait" || pending ? "line-through" : ""}`}>
            {action.title}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-[#8F98B8]">
            {action.withLabel ? <span>↔ {action.withLabel}</span> : null}
            {action.channelLabel ? <span>⌖ {action.channelLabel}</span> : null}
            {due ? <span style={{ color: dueColor }}>◷ {due}</span> : null}
          </p>
          {action.sourceEventTitle ? (
            <p className="mt-1 text-[12px] text-[#8F98B8]">↳ issue du RDV « {action.sourceEventTitle} »</p>
          ) : null}
          {action.href ? (
            <Link href={action.href} className="mt-1 inline-block text-[12px] font-semibold text-[#8B7BFF]">
              Ouvrir la fiche
            </Link>
          ) : null}
        </div>
        <MemberAvatars ids={action.assigneeIds} members={members} size={18} />
      </div>
    </div>
  );
}
