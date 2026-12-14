"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import {
  addMonthsKey,
  agendaTodayKey,
  formatPeriodLabel,
  parisWallToUtcIso,
  startOfWeekMonday,
  weekDayKeys,
} from "@/lib/control/agenda/dates";
import { isBusyPlaceholder } from "@/lib/control/agenda/external";
import { eventVisibleOnMembers } from "@/lib/control/agenda/members";
import { encodeAgendaNextStep } from "@/lib/control/agenda/next-step";
import type { AgendaAction, AgendaBoard, AgendaEvent } from "@/lib/control/agenda/types";
import { AgendaHeader } from "@/components/control/agenda/AgendaHeader";
import { WeekCalendar } from "@/components/control/agenda/WeekCalendar";
import { EventPopover } from "@/components/control/agenda/EventPopover";
import { ActionsPanel } from "@/components/control/agenda/ActionsPanel";
import { EventModal } from "@/components/control/agenda/EventModal";
import { ActionModal } from "@/components/control/agenda/ActionModal";
import { ConnectedCalendarsPanel } from "@/components/control/agenda/ConnectedCalendarsPanel";
import { browserAuthHeaders } from "@/lib/auth/browser-auth-headers";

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
  const [actionsOpen, setActionsOpen] = useState(true);

  useEffect(() => {
    if (window.localStorage.getItem("byound-agenda-actions-open") === "0") setActionsOpen(false);
  }, []);

  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setEventModal({
      title: searchParams.get("title") || "Appel devis SaaS",
      type: "rdv_prospect",
      locationType: "telephone",
      organizationName: searchParams.get("company") || "",
      pipelineDealId: searchParams.get("deal") || "",
      contactName: searchParams.get("contact") || "",
      contactEmail: searchParams.get("email") || "",
    });
    const next = new URLSearchParams(searchParams.toString());
    next.delete("new");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleActionsPanel() {
    setActionsOpen((open) => {
      const next = !open;
      window.localStorage.setItem("byound-agenda-actions-open", next ? "1" : "0");
      return next;
    });
  }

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

  const visibleEvents = board.events.filter(
    (event) => !isBusyPlaceholder(event) && eventVisibleOnMembers(event, selectedIds),
  );
  const visibleActions = board.actions.filter((action) => {
    const owners = action.assigneeIds.length ? action.assigneeIds : [action.createdBy];
    return owners.some((id) => selectedIds.includes(id));
  });

  async function reload() {
    const from = `${addCalendarDaysKey(startOfWeekMonday(dateKey), -14)}T00:00:00.000Z`;
    const to = `${addCalendarDaysKey(startOfWeekMonday(dateKey), 120)}T00:00:00.000Z`;
    const response = await fetch(`/api/super/agenda?from=${from}&to=${to}`, {
      credentials: "include",
      headers: await browserAuthHeaders(),
    });
    if (response.ok) setBoard((await response.json()) as AgendaBoard);
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, view]);

  async function saveEvent(payload: Record<string, unknown>) {
    setFormError("");
    const editing = typeof eventModal === "object" && eventModal?.id;
    const { inviteSend, inviteEmail, inviteMessage, notifyScheduled, ...eventPayload } = payload;
    const headers = await browserAuthHeaders({ "Content-Type": "application/json" });
    const response = await fetch(editing ? `/api/super/agenda/${editing}` : "/api/super/agenda", {
      method: editing ? "PATCH" : "POST",
      credentials: "include",
      headers,
      body: JSON.stringify(eventPayload),
    });
    const json = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!response.ok) {
      setFormError(json.error || `Enregistrement impossible (${response.status})`);
      return;
    }
    const eventId = json.id || (typeof editing === "string" ? editing : "");
    if (eventId && notifyScheduled === true) {
      const inviteEmailNorm = String(inviteEmail ?? "").trim().toLowerCase();
      void fetch(`/api/super/agenda/${eventId}/notify`, {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({
          contactEmail: eventPayload.contactEmail,
          skipEmails: inviteSend && inviteEmailNorm ? [inviteEmailNorm] : [],
        }),
      }).catch(() => undefined);
    }
    if (inviteSend && eventId && inviteEmail) {
      const invited = await fetch(`/api/super/agenda/${eventId}/invite`, {
        method: "POST",
        credentials: "include",
        headers,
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

  async function deleteEvent(eventId: string) {
    setFormError("");
    const headers = await browserAuthHeaders();
    const response = await fetch(`/api/super/agenda/${eventId}`, {
      method: "DELETE",
      credentials: "include",
      headers,
    });
    if (!response.ok) {
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      const message = json.error || "Suppression impossible";
      setFormError(message);
      throw new Error(message);
    }
    setOpenEvent(null);
    setEventModal(null);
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
            dateKey={dateKey}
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
          open={actionsOpen}
          onToggleOpen={toggleActionsPanel}
          onNew={() => setActionModal({})}
          onToggle={toggleAction}
        />
      </div>
      {openEvent ? (
        <EventPopover
          event={openEvent.event}
          members={board.members}
          actions={board.actions}
          onClose={() => setOpenEvent(null)}
          onEdit={() => {
            setEventModal(openEvent.event);
            setOpenEvent(null);
          }}
          onDelete={() => deleteEvent(openEvent.event.id)}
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
          onSaveNotes={async (payload) => {
            const event = openEvent.event;
            const nextStep = encodeAgendaNextStep(payload.nextStep, payload.nextStepDate, payload.nextStepTime);
            const response = await fetch(`/api/super/agenda/${event.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                notes: payload.notes,
                report: payload.report,
                objective: payload.objective,
                needs: payload.needs,
                nextStep,
                presentIds: payload.presentIds,
                presentOther: payload.presentOther,
              }),
            });
            if (!response.ok) {
              const fail = (await response.json().catch(() => ({}))) as { error?: string };
              throw new Error(fail.error || "Enregistrement impossible");
            }
            const title = payload.nextStep.trim();
            const dueDate = payload.nextStepDate;
            const already = board.actions.some(
              (action) =>
                action.sourceEventId === event.id &&
                action.title.trim().toLowerCase() === title.toLowerCase() &&
                action.dueDate === dueDate,
            );
            if (title && dueDate && !already) {
              await fetch("/api/super/agenda/actions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  title,
                  dueDate,
                  sourceEventId: event.id,
                  organizationId: event.organizationId,
                  assigneeIds: payload.presentIds.length ? payload.presentIds : event.participantIds,
                  withLabel: event.contactName || event.organizationName,
                  alert: true,
                }),
              });
              if (payload.nextStepTime) {
                const [hours, minutes] = payload.nextStepTime.split(":").map(Number);
                const startMin = (hours || 0) * 60 + (minutes || 0);
                const endMin = startMin + 30;
                const startsAt = parisWallToUtcIso(dueDate, Math.floor(startMin / 60), startMin % 60);
                const endsAt = parisWallToUtcIso(dueDate, Math.floor(endMin / 60), endMin % 60);
                await fetch("/api/super/agenda", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title,
                    type: "interne",
                    startsAt,
                    endsAt,
                    participantIds: payload.presentIds.length ? payload.presentIds : event.participantIds,
                    organizationId: event.organizationId,
                    contactName: event.contactName,
                    contactEmail: event.contactEmail,
                    locationType: event.locationType,
                    locationLabel: event.locationLabel,
                    alert: true,
                    notifyScheduled: false,
                  }),
                });
              }
            }
            setOpenEvent((current) =>
              current ? { ...current, event: { ...current.event, ...payload, nextStep } } : null,
            );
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
          onDelete={
            eventModal !== true && eventModal.id ? () => deleteEvent(eventModal.id as string) : undefined
          }
          error={formError}
        />
      ) : null}
      {actionModal ? (
        <ActionModal
          members={board.members}
          viewerId={board.viewerId}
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
