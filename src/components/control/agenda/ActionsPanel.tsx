"use client";

import { useMemo, useState } from "react";
import { endOfWeekKey } from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaMember } from "@/lib/control/agenda/types";
import { ActionItem } from "@/components/control/agenda/ActionItem";

export function ActionsPanel({
  actions,
  members,
  viewerId,
  todayKey,
  pendingIds,
  open = true,
  onToggleOpen,
  onNew,
  onToggle,
}: {
  actions: AgendaAction[];
  members: AgendaMember[];
  viewerId: string;
  todayKey: string;
  pendingIds: string[];
  open?: boolean;
  onToggleOpen?: () => void;
  onNew: () => void;
  onToggle: (action: AgendaAction) => void;
}) {
  const [tab, setTab] = useState<"all" | "mine" | "done">("all");
  const [expanded, setExpanded] = useState(false);
  const PREVIEW = 8;
  const weekEnd = endOfWeekKey(todayKey);
  const filtered = actions.filter((action) => {
    if (tab === "done") return action.status === "fait";
    if (action.status === "fait") return false;
    if (tab === "mine") return action.assigneeIds.includes(viewerId);
    return true;
  });
  const groups = useMemo(() => {
    const late: AgendaAction[] = [];
    const week: AgendaAction[] = [];
    const later: AgendaAction[] = [];
    for (const action of filtered) {
      if (tab === "done") {
        later.push(action);
        continue;
      }
      if (action.dueDate && action.dueDate < todayKey) late.push(action);
      else if (!action.dueDate || action.dueDate <= weekEnd) week.push(action);
      else later.push(action);
    }
    return [
      { id: "late", label: "En retard", color: "#FF6B7D", items: late },
      { id: "week", label: "Cette semaine", color: "#8F98B8", items: week },
      { id: "later", label: "Plus tard", color: "#8F98B8", items: later },
    ].filter((group) => group.items.length);
  }, [filtered, tab, todayKey, weekEnd]);

  const hidden = groups.reduce((sum, group) => sum + Math.max(0, group.items.length - PREVIEW), 0);

  const openCount = actions.filter((action) => action.status !== "fait").length;

  if (!open) {
    return (
      <aside className="w-full shrink-0 xl:w-auto">
        <button
          type="button"
          onClick={onToggleOpen}
          className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#1E2747] bg-[#111831] px-4 py-3 text-left xl:h-[min(70vh,720px)] xl:w-12 xl:flex-col xl:items-center xl:justify-start xl:gap-3 xl:px-2 xl:py-4"
          aria-expanded={false}
        >
          <span className="text-sm font-extrabold text-[#EEF0F8] xl:hidden">Actions à mener</span>
          <span className="hidden text-[11px] font-extrabold uppercase tracking-wide text-[#EEF0F8] xl:inline [writing-mode:vertical-rl] xl:rotate-180">
            Actions à mener
          </span>
          {openCount > 0 ? (
            <span className="rounded-full bg-[#6E5BFF] px-2 py-0.5 text-[11px] font-bold text-white">{openCount}</span>
          ) : null}
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-full shrink-0 rounded-2xl border border-[#1E2747] bg-[#111831] p-4 lg:sticky lg:top-[84px] lg:w-[350px]">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-extrabold text-[#EEF0F8]">Actions à mener</h2>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onNew} className="text-sm font-semibold text-[#8B7BFF]">
            + Action
          </button>
          {onToggleOpen ? (
            <button type="button" onClick={onToggleOpen} className="text-sm font-semibold text-[#8F98B8]" aria-expanded>
              Réduire
            </button>
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex gap-1 rounded-full bg-[#0D1328] p-1 text-sm">
        {(
          [
            ["all", "Toutes"],
            ["mine", "Les miennes"],
            ["done", "Terminées"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="flex-1 rounded-full px-2 py-1.5 font-semibold"
            style={{ background: tab === id ? "#1E2747" : "transparent", color: tab === id ? "#EEF0F8" : "#8F98B8" }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-4">
        {groups.length === 0 ? <p className="text-sm text-[#8F98B8]">Aucune action pour l’instant.</p> : null}
        {groups.map((group) => {
          const visible = expanded ? group.items : group.items.slice(0, PREVIEW);
          if (!visible.length) return null;
          return (
            <section key={group.id}>
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide" style={{ color: group.color }}>
                {group.label} {group.items.length}
              </p>
              <div className="space-y-2">
                {visible.map((action) => (
                  <ActionItem
                    key={action.id}
                    action={action}
                    members={members}
                    todayKey={todayKey}
                    pending={pendingIds.includes(action.id)}
                    onToggle={() => onToggle(action)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {!expanded && hidden > 0 ? (
        <button type="button" onClick={() => setExpanded(true)} className="mt-3 text-sm font-semibold text-[#8B7BFF]">
          Voir {hidden} autre{hidden > 1 ? "s" : ""}
        </button>
      ) : null}
    </aside>
  );
}
