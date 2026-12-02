"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import {
  addMonthsKey,
  agendaTodayKey,
  formatPeriodLabel,
  startOfWeekMonday,
  weekDayKeys,
} from "@/lib/control/agenda/dates";
import type { AgendaAction, AgendaBoard, AgendaEvent } from "@/lib/control/agenda/types";
import { AgendaHeader } from "@/components/control/agenda/AgendaHeader";
import { WeekCalendar } from "@/components/control/agenda/WeekCalendar";
import { EventPopover } from "@/components/control/agenda/EventPopover";
import { ActionsPanel } from "@/components/control/agenda/ActionsPanel";
import { EventModal } from "@/components/control/agenda/EventModal";
import { ActionModal } from "@/components/control/agenda/ActionModal";
import { ConnectedCalendarsPanel } from "@/components/control/agenda/ConnectedCalendarsPanel";

type View = "day" | "week" | "month" | "list";

export function TeamAgendaClient({ initial }: { initial: AgendaBoard }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const todayKey = agendaTodayKey();
  const [board, setBoard] = useState(initial);
  const [toast, setToast] = useState<{ id: string; title: string } | null>(null);
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [eventModal, setEventModal] = useState<Partial<AgendaEvent> | true | null>(null);
  const [actionModal, setActionModal] = useState<{ sourceEventId?: string | null; organizationId?: string | null } | null>(null);
  const [formError, setFormError] = useState("");
  const [openEvent, setOpenEvent] = useState<{ event: AgendaEvent; rect: DOMRect } | null>(null);
  const [connectedOpen, setConnectedOpen] = useState(false);

  const weekend = searchParams.get("we") === "1";
  const dateKey = searchParams.get("d") || todayKey;
  const view = (searchParams.get("view") as View | null) || "week";
  const memberParam = searchParams.get("m");
  const selectedIds = memberParam
    ? memberParam.split(",").filter(Boolean)
    : board.members.map((member) => member.id);

  useEffect(() => {
    if (searchParams.get("view")) return;
    if (window.innerWidth < 768) patchQuery({ view: "list" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function patchQuery(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const dayKeys = useMemo(() => {
    if (view === "day") return [dateKey];
    if (view === "list") return weekDayKeys(dateKey, true);
    return weekDayKeys(dateKey, weekend);
  }, [dateKey, view, weekend]);

  const visibleEvents = board.events.filter((event) => event.participantIds.some((id) => selectedIds.includes(id)));
  const visibleActions = board.actions.filter((action) => {
    const owners = action.assigneeIds.length ? action.assigneeIds : [action.createdBy];
    return owners.some((id) => selectedIds.includes(id));
  });

  async function reload() {
    const from = `${addCalendarDaysKey(startOfWeekMonday(dateKey), -7)}T00:00:00.000Z`;
    const to = `${addCalendarDaysKey(startOfWeekMonday(dateKey), 40)}T00:00:00.000Z`;
    const response = await fetch(`/api/super/agenda?from=${from}&to=${to}`);
    if (response.ok) setBoard((await response.json()) as AgendaBoard);
  }

  async function saveEvent(payload: Record<string, unknown>) {
    setFormError("");
    const editing = typeof eventModal === "object" && eventModal?.id;
    const { inviteSend, inviteEmail, inviteMessage, ...eventPayload } = payload;
    const response = await fetch(editing ? `/api/super/agenda/${editing}` : "/api/super/agenda", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventPayload),
    });
    const json = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!response.ok) {
      setFormError(json.error || "Enregistrement impossible");
      return;
    }
    const eventId = json.id || (typeof editing === "string" ? editing : "");
    if (inviteSend && eventId && inviteEmail) {
      const invited = await fetch(`/api/super/agenda/${eventId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          name: eventPayload.contactName,
          role: eventPayload.contactRole,
          organizationId: eventPayload.organizationId,
          message: inviteMessage,
        }),
      });
      if (!invited.ok) {
        const fail = (await invited.json().catch(() => ({}))) as { error?: string };
        setFormError(fail.error || "Rendez-vous enregistré, invitation non envoyée");
      }
    }
    setEventModal(null);
    await reload();
  }

  async function saveAction(payload: Record<string, unknown>) {
    setFormError("");
    const response = await fetch("/api/super/agenda/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      setFormError(json.error || "Action non enregistrée");
      return;
    }
    setActionModal(null);
    await reload();
  }

  function toggleAction(action: AgendaAction) {
    if (action.status === "fait") {
      void fetch(`/api/super/agenda/actions/${encodeURIComponent(action.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "a_faire" }),
      }).then(reload);
      return;
    }
    setPendingIds((current) => [...current, action.id]);
    const timer = window.setTimeout(() => {
      void fetch(`/api/super/agenda/actions/${encodeURIComponent(action.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "fait" }),
      }).then(() => {
        setPendingIds((current) => current.filter((id) => id !== action.id));
        void reload();
      });
      setToast(null);
    }, 2000);
    setToast({ id: action.id, title: action.title });
    (window as unknown as { __agendaUndo?: number }).__agendaUndo = timer;
  }

  function undo() {
    const timer = (window as unknown as { __agendaUndo?: number }).__agendaUndo;
    if (timer) window.clearTimeout(timer);
    setPendingIds([]);
    setToast(null);
  }

  function shift(delta: number) {
    if (view === "month") patchQuery({ d: addMonthsKey(dateKey, delta) });
    else if (view === "day") patchQuery({ d: addCalendarDaysKey(dateKey, delta) });
    else patchQuery({ d: addCalendarDaysKey(dateKey, delta * 7) });
  }

  return (
    <div className="space-y-5 px-4 py-5 sm:px-6">
      <AgendaHeader
        members={board.members}
        selectedIds={selectedIds}
        onToggleMember={(id) => {
          const next = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id];
          patchQuery({ m: next.join(",") });
        }}
        onNewAction={() => setActionModal({})}
        onNewEvent={() => setEventModal(true)}
        onOpenConnected={() => setConnectedOpen(true)}
        periodLabel={formatPeriodLabel(view === "month" ? weekDayKeys(dateKey, true) : dayKeys)}
        view={view}
        onView={(id) => patchQuery({ view: id })}
        onPrev={() => shift(-1)}
        onNext={() => shift(1)}
        onToday={() => patchQuery({ d: todayKey })}
      />
      {formError ? <p className="rounded-xl border border-[#FF6B7D55] bg-[#FF6B7D14] px-3 py-2 text-sm text-[#FF6B7D]">{formError}</p> : null}
      <div className="flex flex-col gap-4 xl:flex-row">
        <div className="min-w-0 flex-1">
          <WeekCalendar
            view={view === "day" || view === "week" || view === "month" || view === "list" ? view : "week"}
            dayKeys={dayKeys}
            todayKey={todayKey}
            events={visibleEvents}
            actions={visibleActions}
            members={board.members}
            selectedId={openEvent?.event.id}
            weekend={weekend}
            onWeekend={() => patchQuery({ we: weekend ? null : "1" })}
            onOpen={(event, rect) => setOpenEvent({ event, rect })}
            onSlot={(startsAt, endsAt) => setEventModal({ startsAt, endsAt })}
            onOpenAction={(action) => {
              if (action.href) router.push(action.href);
            }}
            onMove={(id, startsAt, endsAt) => {
              if (id.startsWith("ext-")) return;
              void fetch(`/api/super/agenda/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ startsAt, endsAt }),
              }).then(reload);
            }}
          />
        </div>
        <ActionsPanel
          actions={visibleActions}
          members={board.members}
          viewerId={board.viewerId}
          todayKey={todayKey}
          pendingIds={pendingIds}
          onNew={() => setActionModal({})}
          onToggle={toggleAction}
        />
      </div>
      {openEvent ? (
        <EventPopover
          event={openEvent.event}
          members={board.members}
          actions={board.actions}
          anchor={openEvent.rect}
          onClose={() => setOpenEvent(null)}
          onEdit={() => {
            setEventModal(openEvent.event);
            setOpenEvent(null);
          }}
          onCopyToAgenda={() => {
            const event = openEvent.event;
            setEventModal({
              title: event.isPrivateMasked || event.title === "Occupé" ? "" : event.title,
              type: "interne",
              startsAt: event.startsAt,
              endsAt: event.endsAt,
              allDay: event.allDay,
              locationType: event.locationType,
              locationLabel: event.locationLabel,
              visioUrl: event.visioUrl,
            });
            setOpenEvent(null);
          }}
          onToggleAction={(id, status) => {
            void fetch(`/api/super/agenda/actions/${encodeURIComponent(id)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status }),
            }).then(reload);
          }}
          onAddAction={() => {
            setActionModal({ sourceEventId: openEvent.event.id, organizationId: openEvent.event.organizationId });
            setOpenEvent(null);
          }}
          onSaveReport={async (report, lines) => {
            const event = openEvent.event;
            await fetch(`/api/super/agenda/${event.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: event.title,
                type: event.type,
                startsAt: event.startsAt,
                endsAt: event.endsAt,
                participantIds: event.participantIds,
                locationType: event.locationType,
                locationLabel: event.locationLabel,
                visioUrl: event.visioUrl,
                organizationId: event.organizationId,
                contactName: event.contactName,
                contactRole: event.contactRole,
                objective: event.objective,
                notes: event.notes,
                report,
              }),
            });
            for (const line of lines) {
              await fetch("/api/super/agenda/actions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  title: line,
                  sourceEventId: openEvent.event.id,
                  organizationId: openEvent.event.organizationId,
                  assigneeIds: openEvent.event.participantIds,
                }),
              });
            }
            await reload();
          }}
        />
      ) : null}
      {eventModal ? (
        <EventModal
          members={board.members}
          viewerId={board.viewerId}
          initial={eventModal === true ? undefined : eventModal}
          onClose={() => setEventModal(null)}
          onSave={saveEvent}
        />
      ) : null}
      {actionModal ? (
        <ActionModal
          members={board.members}
          viewerId={board.viewerId}
          events={board.events}
          initial={actionModal}
          onClose={() => setActionModal(null)}
          onSave={saveAction}
        />
      ) : null}
      {connectedOpen ? (
        <ConnectedCalendarsPanel
          onClose={() => setConnectedOpen(false)}
          onSynced={() => {
            void reload();
          }}
        />
      ) : null}
      {toast ? (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-[#1E2747] bg-[#111831] px-4 py-3 text-sm text-[#EEF0F8] shadow-xl">
          Action cochée
          <button type="button" onClick={undo} className="font-semibold text-[#8B7BFF]">
            Annuler
          </button>
        </div>
      ) : null}
    </div>
  );
}
