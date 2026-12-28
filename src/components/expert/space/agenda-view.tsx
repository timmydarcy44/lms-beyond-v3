"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { closeOpenAgendaSlot, createExpertSlot, saveAgendaSettings } from "@/app/dashboard/expert/space-actions";
import { AppleSuccessOverlay } from "@/components/expert/apple-success-overlay";
import { ExpertPageFrame, ExpertPageHeader, ExpertPrimaryButton, HeroCard, SegmentBar } from "@/components/expert/expert-ui";
import { PraticienSlotModal } from "@/components/praticien/slot-create-modal";
import { CareDarkSelect } from "@/components/praticien/ui/dark-select";
import { CarePillGroup } from "@/components/praticien/ui/pill-group";
import { CareSegmented } from "@/components/praticien/ui/segmented";
import { BUFFER_PRESETS, clampBufferMin, clampSessionDuration, SESSION_DURATION_PRESETS } from "@/lib/praticien/session-split";
import { appointmentSourceId, formatAgendaClientName } from "@/lib/care/appointment-label";
import { praticienPaths } from "@/lib/care/dashboard-paths";
import { addDays, isSameDay, longDayLabel, NOTICE_HOUR_OPTIONS, slotsOverlap, weekdayShort, type ExpertSlot, type NoticeHours, type SlotFormat, type SlotKind } from "@/lib/expert/space-model";
import { parisYmd } from "@/lib/praticien/dashboard-home";

export type AgendaPatient = { id: string; first_name: string; last_name: string; email: string };

type Draft = { date: Date; start: string; end: string };

const HOUR_PX = 52;
const SNAP_MINUTES = 15;
const DAY_MINUTES = 24 * 60;
const GRID_HEIGHT = 24 * HOUR_PX;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function minutesToTime(minutes: number) {
  const clamped = Math.max(0, Math.min(DAY_MINUTES, minutes));
  const hours = Math.floor(clamped / 60) % 24;
  const mins = clamped % 60;
  if (clamped >= DAY_MINUTES) return "24:00";
  return `${pad(hours)}:${pad(mins)}`;
}

function timeToMinutes(value: string) {
  if (value === "24:00") return DAY_MINUTES;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function patientLabel(patient: AgendaPatient) {
  return [patient.first_name, patient.last_name].filter(Boolean).join(" ").trim() || patient.email;
}

function dayAtMidnight(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function sameAgendaDay(slotStart: string, day: Date) {
  return parisYmd(new Date(slotStart)) === parisYmd(day);
}

function nextRdvDay(slots: ExpertSlot[], from: Date) {
  const hit = slots
    .filter((slot) => slot.kind === "rendez_vous" && !String(slot.importStatus ?? "").startsWith("annule"))
    .map((slot) => new Date(slot.startsAt))
    .filter((date) => !Number.isNaN(date.getTime()) && date.getTime() >= from.getTime() - 6 * 60 * 60 * 1000)
    .sort((a, b) => a.getTime() - b.getTime())[0];
  return hit ? dayAtMidnight(hit) : from;
}

function kindLabel(kind: SlotKind, occupied: boolean) {
  if (occupied) return "Occupé";
  if (kind === "indisponible") return "Indisponible";
  if (kind === "formation") return "Formation";
  if (kind === "disponible") return "Disponible";
  return "Rendez-vous";
}

export function AgendaView({
  slots,
  format,
  noticeHours,
  patients,
  presetClientId,
  variant = "expert",
  sessionDurationMin = 50,
  bufferMin = 0,
  cabinetAddress = "",
}: {
  slots: ExpertSlot[];
  format: SlotFormat;
  noticeHours: NoticeHours;
  patients: AgendaPatient[];
  presetClientId?: string | null;
  variant?: "expert" | "praticien";
  sessionDurationMin?: number;
  bufferMin?: number;
  cabinetAddress?: string | null;
}) {
  const today = useMemo(() => dayAtMidnight(new Date()), []);
  const initialSelected = useMemo(() => nextRdvDay(slots, today), [slots, today]);
  const [start, setStart] = useState(() => {
    const selectedDay = nextRdvDay(slots, dayAtMidnight(new Date()));
    const base = dayAtMidnight(new Date());
    return selectedDay.getTime() - base.getTime() > 6 * 24 * 60 * 60 * 1000 ? selectedDay : base;
  });
  const [selected, setSelected] = useState(initialSelected);
  const [view, setView] = useState<"day" | "week">(variant === "praticien" ? "week" : "day");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const router = useRouter();
  const [defaultFormat, setDefaultFormat] = useState(format);
  const [notice, setNotice] = useState(noticeHours);
  const [defaultDuration, setDefaultDuration] = useState(clampSessionDuration(sessionDurationMin));
  const [defaultBuffer, setDefaultBuffer] = useState(clampBufferMin(bufferMin));
  const praticien = variant === "praticien";
  const [success, setSuccess] = useState<{ title: string; subtitle?: string } | null>(null);
  const [openedSlot, setOpenedSlot] = useState<ExpertSlot | null>(null);
  const visibleSlots = slots.filter((slot) => {
    if (String(slot.importStatus ?? "").startsWith("annule")) return false;
    if (slot.kind !== "disponible") return true;
    return !slots.some(
      (other) =>
        other.id !== slot.id &&
        (other.kind === "rendez_vous" || other.kind === "formation" || other.kind === "indisponible" || Boolean(other.bookingId)) &&
        !String(other.importStatus ?? "").startsWith("annule") &&
        slotsOverlap(slot.startsAt, slot.endsAt, other.startsAt, other.endsAt),
    );
  });
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const horizonEnd = addDays(today, 7);
  const upcoming = visibleSlots.filter((slot) => {
    const date = new Date(slot.startsAt);
    return date >= today && date < horizonEnd;
  });
  const free = upcoming.filter((slot) => slot.kind === "disponible" && !slot.missionId && !slot.bookingId);
  const gridDays = view === "week" ? days : [selected];

  const openDraft = (next: Draft) => {
    setDraft(next);
    setSelected(next.date);
    setOpen(true);
  };

  const openPraticienRdv = async (slot: ExpertSlot) => {
    const sourceId = appointmentSourceId(slot);
    if (slot.clientId) {
      router.push(`${praticienPaths.dossier(slot.clientId)}?rdv=${encodeURIComponent(sourceId)}&at=${encodeURIComponent(slot.startsAt)}`);
      return;
    }
    if (!slot.clientEmail) {
      toast.error("Fiche client introuvable pour ce rendez-vous.");
      setOpenedSlot(slot);
      return;
    }
    const res = await fetch("/api/expert/care/clients/ensure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: slot.clientFirstName,
        last_name: slot.clientLastName,
        email: slot.clientEmail,
        phone: slot.clientPhone,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.client?.id) {
      toast.error(json.error ?? "Fiche client introuvable");
      setOpenedSlot(slot);
      return;
    }
    router.push(`${praticienPaths.dossier(String(json.client.id))}?rdv=${encodeURIComponent(sourceId)}&at=${encodeURIComponent(slot.startsAt)}`);
  };

  return (
    <ExpertPageFrame>
      <AppleSuccessOverlay
        open={Boolean(success)}
        title={success?.title ?? ""}
        subtitle={success?.subtitle}
        onClose={() => setSuccess(null)}
        autoCloseMs={2800}
      />
      <ExpertPageHeader
        title="Mon agenda"
        subtitle="Rendez-vous passés et à venir. La vue Semaine affiche les 7 prochains jours."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-[#12141A] p-1">
              <button
                type="button"
                onClick={() => setView("day")}
                className={`h-10 rounded-full px-4 text-sm font-extrabold ${view === "day" ? "bg-white text-[#070b1f]" : "text-[#B5BAC6]"}`}
              >
                Jour
              </button>
              <button
                type="button"
                onClick={() => setView("week")}
                className={`h-10 rounded-full px-4 text-sm font-extrabold ${view === "week" ? "bg-white text-[#070b1f]" : "text-[#B5BAC6]"}`}
              >
                Semaine
              </button>
            </div>
            <ExpertPrimaryButton
              onClick={() =>
                openDraft({ date: selected, start: "09:00", end: "10:00" })
              }
            >
              Ajouter un créneau
            </ExpertPrimaryButton>
          </div>
        }
      />
      <section className="rounded-[28px] bg-[#12141A] p-3">
        <div className="flex items-center gap-2">
          <IconButton label="Jours précédents" onClick={() => setStart(addDays(start, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
            {days.map((day) => {
              const active = isSameDay(day, selected);
              const occupied = visibleSlots.some(
                (slot) =>
                  sameAgendaDay(slot.startsAt, day) &&
                  (Boolean(slot.missionId) || slot.kind === "rendez_vous" || slot.kind === "formation"),
              );
              const hasFree = visibleSlots.some(
                (slot) => !slot.missionId && slot.kind !== "rendez_vous" && sameAgendaDay(slot.startsAt, day),
              );
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelected(day);
                    setView("day");
                  }}
                  className={`flex min-w-[72px] flex-1 flex-col items-center rounded-[22px] px-2 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9AEFF] ${active ? "bg-white text-[#070b1f]" : "text-[#F4F5F7]"}`}
                >
                  <span className="text-xs font-semibold">{weekdayShort(day)}</span>
                  <span className="text-[22px] font-extrabold leading-none">{day.getDate()}</span>
                  <span className="mt-0.5 text-[10px] font-semibold opacity-70">
                    {day.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}
                  </span>
                  <span className={`mt-1 h-1.5 w-1.5 rounded-full ${occupied ? (active ? "bg-[#04140C]" : "bg-[#7C83FF]") : hasFree ? "bg-[#9096A3]" : "bg-transparent"}`} />
                </button>
              );
            })}
          </div>
          <IconButton label="Jours suivants" onClick={() => setStart(addDays(start, 7))}>
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="overflow-hidden rounded-[28px] bg-[#12141A] p-4">
          <h2 className="text-base font-extrabold">{view === "week" ? "Semaine" : longDayLabel(selected)}</h2>
          <p className="mt-1 text-sm text-[#9096A3]">Sélectionnez une plage horaire de 00h à 00h pour poser un rendez-vous.</p>
          <AgendaGrid
            days={gridDays}
            slots={visibleSlots}
            onSelect={(range) => openDraft(range)}
            onOpenSlot={(slot) => {
              if (praticien && slot.kind === "rendez_vous") {
                void openPraticienRdv(slot);
                return;
              }
              setOpenedSlot(slot);
            }}
          />
        </section>
        <div className="space-y-4">
          <HeroCard>
            <p className="text-sm font-semibold text-[#B5BAC6]">Créneaux libres · 7 prochains jours</p>
            <p className="mt-2 text-[64px] font-extrabold leading-none tracking-[-0.05em]">
              {free.length} <span className="text-[28px] text-[#9096A3]">/ {upcoming.length}</span>
            </p>
            <div className="mt-4">
              <SegmentBar total={Math.max(upcoming.length, 1)} filled={free.length} />
            </div>
            <p className="mt-4 text-sm text-[#B5BAC6]">
              Un créneau Disponible reste ouvert à la réservation. Indisponible bloque les rendez-vous.
            </p>
            <div className="mt-5">
              <ExpertPrimaryButton onClick={() => openDraft({ date: selected, start: "09:00", end: "10:00" })}>
                Ajouter un créneau
              </ExpertPrimaryButton>
            </div>
          </HeroCard>
          <section className="space-y-4 rounded-[28px] bg-[#12141A] p-5">
            <Setting
              label="Synchroniser mon agenda"
              hint="Google Agenda ou Outlook"
              control={<span className="rounded-full bg-[#1E2130] px-3 py-1 text-xs font-bold text-[#9096A3]">Bientôt</span>}
            />
            <Setting
              label="Format par défaut"
              hint="Pour les nouveaux créneaux"
              control={
                praticien ? (
                  <CareSegmented
                    label="Format par défaut"
                    value={defaultFormat === "presentiel" || defaultFormat === "both" ? defaultFormat : "visio"}
                    onChange={(value) => {
                      setDefaultFormat(value);
                      void saveAgendaSettings({ format: value });
                    }}
                    options={[
                      { value: "visio", label: "Visio" },
                      { value: "presentiel", label: "Cabinet" },
                      { value: "both", label: "Les deux" },
                    ]}
                  />
                ) : (
                  <CareDarkSelect
                    label="Format par défaut"
                    value={defaultFormat === "presentiel" ? "presentiel" : "visio"}
                    options={[
                      { value: "visio", label: "Visio" },
                      { value: "presentiel", label: "Présentiel" },
                    ]}
                    onChange={(value) => {
                      const next = value as SlotFormat;
                      setDefaultFormat(next);
                      void saveAgendaSettings({ format: next });
                    }}
                  />
                )
              }
            />
            <Setting
              label="Délai de prévenance"
              hint="Avant qu'on puisse vous réserver"
              control={
                <CareDarkSelect
                  label="Délai de prévenance"
                  value={String(notice)}
                  options={NOTICE_HOUR_OPTIONS.map((option) => ({ value: String(option.value), label: option.label }))}
                  onChange={(value) => {
                    const next = Number(value) as NoticeHours;
                    setNotice(next);
                    void saveAgendaSettings({ noticeHours: next });
                  }}
                />
              }
            />
            {praticien ? (
              <>
                <Setting
                  label="Durée de séance par défaut"
                  hint="30 à 90 min, ou une valeur libre"
                  control={
                    <div className="space-y-2">
                      <CarePillGroup
                        label="Durée de séance par défaut"
                        value={SESSION_DURATION_PRESETS.includes(defaultDuration as (typeof SESSION_DURATION_PRESETS)[number]) ? defaultDuration : "autre"}
                        onChange={(value) => {
                          const next = value === "autre" ? 40 : Number(value);
                          setDefaultDuration(next);
                          void saveAgendaSettings({ sessionDurationMin: next });
                        }}
                        options={[
                          ...SESSION_DURATION_PRESETS.map((item) => ({ value: item as number | "autre", label: `${item} min` })),
                          { value: "autre" as const, label: "Libre" },
                        ]}
                      />
                      {SESSION_DURATION_PRESETS.includes(defaultDuration as (typeof SESSION_DURATION_PRESETS)[number]) ? null : (
                        <input
                          type="number"
                          min={15}
                          max={240}
                          step={5}
                          value={defaultDuration}
                          aria-label="Durée libre en minutes"
                          onChange={(event) => {
                            const next = clampSessionDuration(event.target.value);
                            setDefaultDuration(next);
                            void saveAgendaSettings({ sessionDurationMin: next });
                          }}
                          className="h-[50px] w-28 rounded-[14px] border border-[#2E2830] bg-[#1B171D] px-3 text-sm font-bold"
                        />
                      )}
                    </div>
                  }
                />
                <Setting
                  label="Temps entre les séances"
                  hint="Pause entre deux rendez-vous"
                  control={
                    <CarePillGroup
                      label="Temps entre les séances"
                      value={defaultBuffer}
                      onChange={(value) => {
                        setDefaultBuffer(value);
                        void saveAgendaSettings({ bufferMin: value });
                      }}
                      options={BUFFER_PRESETS.map((item) => ({ value: item, label: item === 0 ? "Aucun" : `${item} min` }))}
                    />
                  }
                />
              </>
            ) : null}
          </section>
        </div>
      </div>
      {openedSlot ? (
        openedSlot.kind === "disponible" ? (
          <OpenSlotSheet
            slot={openedSlot}
            onClose={() => setOpenedSlot(null)}
            onClosed={() => {
              setOpenedSlot(null);
              setSuccess({ title: "Créneau fermé", subtitle: "Il n’est plus proposé à la réservation." });
              router.refresh();
            }}
          />
        ) : (
          <AppointmentSheet slot={openedSlot} onClose={() => setOpenedSlot(null)} />
        )
      ) : null}
      {open && draft && praticien ? (
        <PraticienSlotModal
          date={draft.date}
          start={draft.start}
          end={draft.end}
          format={defaultFormat}
          sessionDurationMin={defaultDuration}
          bufferMin={defaultBuffer}
          cabinetAddress={cabinetAddress}
          onClose={() => {
            setOpen(false);
            setDraft(null);
          }}
          onSaved={(result) => {
            setOpen(false);
            setDraft(null);
            setSuccess({ title: result.title, subtitle: result.subtitle });
            router.refresh();
          }}
        />
      ) : null}
      {open && draft && !praticien ? (
        <SlotModal
          date={draft.date}
          start={draft.start}
          end={draft.end}
          format={defaultFormat === "both" ? "visio" : defaultFormat}
          patients={patients}
          presetClientId={presetClientId}
          onClose={() => {
            setOpen(false);
            setDraft(null);
          }}
          onBooked={(result) => {
            setOpen(false);
            setDraft(null);
            setSuccess({ title: result.title, subtitle: result.subtitle });
            router.refresh();
          }}
        />
      ) : null}
    </ExpertPageFrame>
  );
}

function AgendaGrid({
  days,
  slots,
  onSelect,
  onOpenSlot,
}: {
  days: Date[];
  slots: ExpertSlot[];
  onSelect: (draft: Draft) => void;
  onOpenSlot: (slot: ExpertSlot) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ day: number; from: number; to: number } | null>(null);
  const [hover, setHover] = useState<{ slot: ExpertSlot; x: number; y: number } | null>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 8 * HOUR_PX });
  }, [days.length, days[0]?.toISOString()]);

  const resolvePoint = (event: ReactPointerEvent<HTMLDivElement>) => {
    const grid = event.currentTarget;
    const rect = grid.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const labelWidth = 56;
    const colWidth = Math.max(1, (grid.clientWidth - labelWidth) / days.length);
    const dayIndex = Math.max(0, Math.min(days.length - 1, Math.floor((x - labelWidth) / colWidth)));
    const raw = (y / HOUR_PX) * 60;
    const minutes = Math.max(0, Math.min(DAY_MINUTES - SNAP_MINUTES, Math.round(raw / SNAP_MINUTES) * SNAP_MINUTES));
    return { dayIndex, minutes };
  };

  return (
    <div
      ref={scroller}
      className="relative mt-4 max-h-[70vh] overflow-auto rounded-[22px] border border-[#1E2130]"
    >
      <div data-agenda-head className="sticky top-0 z-20 grid border-b border-[#1E2130] bg-[#12141A]" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
        <div />
        {days.map((day) => (
          <div key={day.toISOString()} className="px-2 py-2 text-center text-xs font-extrabold text-[#B5BAC6]">
            {weekdayShort(day)} {day.getDate()} {day.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}
          </div>
        ))}
      </div>
      <div
        data-agenda-grid
        className="relative touch-none select-none"
        style={{ height: GRID_HEIGHT, minWidth: days.length > 1 ? 640 : undefined }}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("[data-slot]")) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = resolvePoint(event);
          setDrag({ day: point.dayIndex, from: point.minutes, to: point.minutes + SNAP_MINUTES });
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const point = resolvePoint(event);
          setDrag((current) => (current ? { ...current, to: point.minutes + SNAP_MINUTES } : current));
        }}
        onPointerUp={(event) => {
          event.currentTarget.releasePointerCapture(event.pointerId);
          setDrag((current) => {
            if (!current) return current;
            const from = Math.min(current.from, current.to - SNAP_MINUTES);
            const to = Math.max(current.from + SNAP_MINUTES, current.to);
            onSelect({ date: days[current.day] ?? days[0], start: minutesToTime(from), end: minutesToTime(to) });
            return null;
          });
        }}
      >
        <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="relative">
            {Array.from({ length: 25 }, (_, hour) => (
              <div key={hour} className="absolute right-2 text-[10px] font-bold text-[#9096A3]" style={{ top: hour * HOUR_PX - 6 }}>
                {hour === 24 ? "00h" : `${pad(hour)}h`}
              </div>
            ))}
          </div>
          {days.map((day, dayIndex) => (
            <div key={day.toISOString()} className="relative border-l border-[#1E2130]">
              {Array.from({ length: 24 }, (_, hour) => (
                <div key={hour} className="absolute inset-x-0 border-t border-[#1E2130]/80" style={{ top: hour * HOUR_PX, height: HOUR_PX }}>
                  <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-[#1E2130]/50" />
                </div>
              ))}
              {slots.filter((slot) => sameAgendaDay(slot.startsAt, day)).length === 0 ? (
                <p className="absolute inset-x-2 top-[8.5rem] text-center text-[11px] font-semibold text-[#9096A3]">
                  Aucun rendez-vous ce jour
                </p>
              ) : null}
              {slots
                .filter((slot) => sameAgendaDay(slot.startsAt, day))
                .map((slot) => {
                  const occupied = Boolean(slot.missionId) || slot.kind === "rendez_vous" || slot.kind === "formation";
                  const startMin = minutesOfDate(new Date(slot.startsAt));
                  const endMin = minutesOfDate(new Date(slot.endsAt));
                  const kind = slot.kind ?? "rendez_vous";
                  const clickable = kind === "rendez_vous" || kind === "formation" || kind === "disponible";
                  return (
                    <article
                      key={slot.id}
                      data-slot
                      role={clickable ? "button" : undefined}
                      tabIndex={clickable ? 0 : undefined}
                      onClick={clickable ? () => onOpenSlot(slot) : undefined}
                      onKeyDown={clickable ? (event) => event.key === "Enter" && onOpenSlot(slot) : undefined}
                      onMouseEnter={(event) => {
                        if (kind !== "rendez_vous" && kind !== "formation" && kind !== "disponible") return;
                        const rect = event.currentTarget.getBoundingClientRect();
                        setHover({ slot, x: rect.left + rect.width / 2, y: rect.top });
                      }}
                      onMouseLeave={() => setHover((current) => (current?.slot.id === slot.id ? null : current))}
                      className={`absolute inset-x-1 overflow-hidden rounded-xl px-2 py-1 text-[11px] ${
                        kind === "indisponible"
                          ? "bg-[#1E2130] text-[#9096A3]"
                          : kind === "disponible"
                            ? "cursor-pointer border border-dashed border-[#7C83FF]/50 bg-[#7C83FF]/10"
                            : occupied
                              ? "cursor-pointer bg-[#7C83FF] text-[#070b1f]"
                              : "bg-[#262A36]"
                      }`}
                      style={{
                        top: (startMin / 60) * HOUR_PX,
                        height: Math.max(22, ((endMin - startMin) / 60) * HOUR_PX),
                      }}
                    >
                      <p className="font-extrabold truncate">
                        {kind === "formation"
                          ? slot.title || "Formation"
                          : kind === "rendez_vous"
                            ? formatAgendaClientName(slot)
                            : kindLabel(kind, occupied)}
                      </p>
                      {kind === "rendez_vous" ? (
                        <>
                          <p className="truncate tabular-nums">
                            {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(slot.startsAt))}
                          </p>
                          <p className="truncate">{slot.reason || slot.serviceName || "Rendez-vous"}</p>
                        </>
                      ) : (
                        <p className="truncate">
                          {kind === "formation"
                            ? slot.client || slot.location || "Mandat Byound"
                            : slot.client || slot.location || slot.title || ""}
                        </p>
                      )}
                    </article>
                  );
                })}
              {drag && drag.day === dayIndex ? (
                <div
                  className="pointer-events-none absolute inset-x-1 rounded-xl bg-[#7C83FF]/35 ring-1 ring-[#7C83FF]"
                  style={{
                    top: (Math.min(drag.from, drag.to) / 60) * HOUR_PX,
                    height: Math.max(16, (Math.abs(drag.to - drag.from) / 60) * HOUR_PX),
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {hover ? <AgendaHoverCard slot={hover.slot} x={hover.x} y={hover.y} /> : null}
    </div>
  );
}

function minutesOfDate(date: Date) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function Setting({ label, hint, control }: { label: string; hint: string; control: ReactNode }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-extrabold">{label}</p>
        <p className="text-xs text-[#9096A3]">{hint}</p>
      </div>
      {control}
    </div>
  );
}

function AgendaHoverCard({ slot, x, y }: { slot: ExpertSlot; x: number; y: number }) {
  if (typeof document === "undefined") return null;
  const start = new Date(slot.startsAt);
  const end = new Date(slot.endsAt);
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(start);
  const timeFmt = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
  const firstName = String(slot.clientFirstName ?? "").trim();
  const lastName = String(slot.clientLastName ?? "").trim();
  const below = y < 160;
  const open = slot.kind === "disponible";
  return createPortal(
    <div
      className={`pointer-events-none fixed z-[200] w-[260px] -translate-x-1/2 rounded-2xl bg-white p-3 text-[#07080B] shadow-[0_18px_40px_rgba(0,0,0,0.28)] ${below ? "" : "-translate-y-full"}`}
      style={{ left: Math.min(Math.max(130, x), typeof window !== "undefined" ? window.innerWidth - 130 : x), top: below ? y + 8 : Math.max(12, y - 8) }}
    >
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#6B7180]">
        {open ? "Créneau ouvert" : slot.kind === "formation" ? "Formation" : "Rendez-vous"}
      </p>
      {open ? (
        <p className="mt-1 text-sm font-extrabold leading-tight">Disponible · {slot.format === "presentiel" ? "Cabinet" : "Visio"}</p>
      ) : slot.kind === "formation" ? (
        <p className="mt-1 text-sm font-extrabold leading-tight">{slot.title || "Formation"}</p>
      ) : (
        <>
          {firstName ? (
            <p className="mt-1 text-sm font-semibold leading-tight">
              <span className="text-[#6B7180]">Prénom</span> {firstName}
            </p>
          ) : null}
          {lastName ? (
            <p className="text-sm font-semibold leading-tight">
              <span className="text-[#6B7180]">Nom</span> {lastName.toLocaleUpperCase("fr-FR")}
            </p>
          ) : !firstName ? (
            <p className="mt-1 text-sm font-extrabold leading-tight">{formatAgendaClientName(slot)}</p>
          ) : null}
        </>
      )}
      {!open ? (
        <p className="mt-1 text-xs font-semibold text-[#3C4250]">{slot.reason || slot.serviceName || slot.title || "Séance"}</p>
      ) : (
        <p className="mt-1 text-xs font-semibold text-[#3C4250]">Cliquez pour fermer ce créneau</p>
      )}
      <p className="mt-2 text-xs font-semibold">{dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</p>
      <p className="text-xs font-semibold tabular-nums">
        {timeFmt.format(start)} – {timeFmt.format(end)}
      </p>
    </div>,
    document.body,
  );
}

function OpenSlotSheet({
  slot,
  onClose,
  onClosed,
}: {
  slot: ExpertSlot;
  onClose: () => void;
  onClosed: () => void;
}) {
  const [pending, setPending] = useState(false);
  const start = new Date(slot.startsAt);
  const when = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(start);
  const until = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(slot.endsAt));
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-[28px] bg-[#12141A] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="agenda-open-slot-title"
      >
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9096A3]">Créneau ouvert</p>
        <h2 id="agenda-open-slot-title" className="mt-2 text-2xl font-extrabold tracking-tight">
          Disponible
        </h2>
        <p className="mt-1 text-sm text-[#B5BAC6]">
          {when} – {until} · {slot.format === "presentiel" ? "Cabinet" : "Visio"}
        </p>
        <p className="mt-4 text-sm text-[#B5BAC6]">Fermer ce créneau le retire de l’agenda et de la page de présentation.</p>
        <div className="mt-6 grid gap-2">
          <button
            type="button"
            disabled={pending}
            className="h-12 w-full rounded-full bg-[#F4F5F7] text-sm font-extrabold text-[#07080B] disabled:opacity-50"
            onClick={() => {
              setPending(true);
              void closeOpenAgendaSlot(slot.id).then((result) => {
                setPending(false);
                if (!result.ok) {
                  toast.error(result.error ?? "Impossible de fermer ce créneau.");
                  return;
                }
                onClosed();
              });
            }}
          >
            {pending ? "Fermeture…" : "Fermer ce créneau"}
          </button>
          <button type="button" className="h-12 w-full rounded-full bg-[#1E2130] text-sm font-extrabold text-[#F4F5F7]" onClick={onClose}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

function AppointmentSheet({ slot, onClose }: { slot: ExpertSlot; onClose: () => void }) {
  const start = new Date(slot.startsAt);
  const end = new Date(slot.endsAt);
  const when = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(start);
  const until = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(end);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-[28px] bg-[#12141A] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="agenda-rdv-title"
      >
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9096A3]">
          {slot.kind === "formation" ? "Formation mandatée" : "Rendez-vous"}
        </p>
        <h2 id="agenda-rdv-title" className="mt-2 text-2xl font-extrabold tracking-tight">
          {slot.kind === "formation" ? slot.title || "Formation" : slot.client || "Patient"}
        </h2>
        <p className="mt-1 text-sm text-[#B5BAC6]">
          {slot.kind === "formation"
            ? slot.client || slot.location || "Mandat Byound"
            : slot.serviceName || slot.title || "Séance"}
        </p>
        <dl className="mt-5 space-y-3 text-sm">
          <div>
            <dt className="text-[#9096A3]">Quand</dt>
            <dd className="font-extrabold">
              {when} – {until}
            </dd>
          </div>
          <div>
            <dt className="text-[#9096A3]">Format</dt>
            <dd className="font-extrabold">
              {slot.kind === "formation"
                ? slot.format === "presentiel"
                  ? slot.location || "Présentiel"
                  : "Visio"
                : slot.format === "presentiel"
                  ? "Cabinet"
                  : "Visio"}
            </dd>
          </div>
          {slot.clientEmail ? (
            <div>
              <dt className="text-[#9096A3]">E-mail</dt>
              <dd>
                <a className="font-extrabold text-[#7C83FF]" href={`mailto:${slot.clientEmail}`}>
                  {slot.clientEmail}
                </a>
              </dd>
            </div>
          ) : null}
          {slot.clientPhone ? (
            <div>
              <dt className="text-[#9096A3]">Téléphone</dt>
              <dd>
                <a className="font-extrabold text-[#7C83FF]" href={`tel:${slot.clientPhone}`}>
                  {slot.clientPhone}
                </a>
              </dd>
            </div>
          ) : null}
          {slot.notes ? (
            <div>
              <dt className="text-[#9096A3]">Message</dt>
              <dd className="text-[#DADDE4]">{slot.notes}</dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-6 grid gap-2">
          <a
            href={
              slot.kind === "formation"
                ? slot.missionId
                  ? `/dashboard/expert/interventions/${slot.missionId}`
                  : "/dashboard/expert/interventions"
                : slot.practitionerSlug
                  ? `/care/praticiens/${slot.practitionerSlug}`
                  : "/dashboard/praticien/profil?edit=1#byound-care"
            }
            className="flex h-12 items-center justify-center rounded-full bg-[#7C83FF] text-sm font-extrabold text-[#07080B]"
          >
            {slot.kind === "formation" ? "Voir la mission" : "Voir la fiche"}
          </a>
          <button type="button" className="h-12 w-full rounded-full bg-[#F4F5F7] text-sm font-extrabold text-[#07080B]" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E2130] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9AEFF]"
    >
      {children}
    </button>
  );
}

function SlotModal({
  date,
  start,
  end,
  format,
  patients,
  presetClientId,
  onClose,
  onBooked,
}: {
  date: Date;
  start: string;
  end: string;
  format: SlotFormat;
  patients: AgendaPatient[];
  presetClientId?: string | null;
  onClose: () => void;
  onBooked: (result: { title: string; subtitle?: string }) => void;
}) {
  const [pending, setPending] = useState(false);
  const [kind, setKind] = useState<SlotKind>(presetClientId ? "rendez_vous" : "disponible");
  const [clientId, setClientId] = useState(presetClientId ?? "");
  const [creating, setCreating] = useState(false);
  const [list, setList] = useState(patients);
  const iso = toIsoDate(date);
  const defaultLocation = format === "visio" ? "Visio" : "";

  useEffect(() => {
    let ignore = false;
    void fetch("/api/expert/care/clients", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (ignore || !Array.isArray(json?.clients)) return;
        setList(
          json.clients.map((row: AgendaPatient) => ({
            id: String(row.id),
            first_name: String(row.first_name ?? ""),
            last_name: String(row.last_name ?? ""),
            email: String(row.email ?? ""),
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, []);

  const save = async (form: HTMLFormElement, notify: boolean) => {
    const data = new FormData(form);
    let chosen = String(data.get("clientId") ?? clientId);
    if (creating) {
      const res = await fetch("/api/expert/care/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: String(data.get("first_name") ?? ""),
          last_name: String(data.get("last_name") ?? ""),
          email: String(data.get("email") ?? ""),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Patient impossible à créer");
      chosen = json.client.id;
      setList((current) => [...current, json.client]);
    }
    const slotKind = String(data.get("kind")) as SlotKind;
    const result = await createExpertSlot({
      date: String(data.get("date")),
      start: String(data.get("start")),
      end: String(data.get("end")),
      format: String(data.get("format")) as SlotFormat,
      kind: slotKind,
      location: String(data.get("location") ?? ""),
      weekly: data.get("weekly") === "on",
      clientId: slotKind === "rendez_vous" && chosen ? chosen : null,
      notify,
    });
    if (!result.ok) throw new Error(result.error ?? "Créneau impossible");
    const patient = list.find((row) => row.id === chosen);
    const name = patient ? patientLabel(patient) : creating ? [String(data.get("first_name") ?? ""), String(data.get("last_name") ?? "")].filter(Boolean).join(" ") : "";
    if (slotKind === "rendez_vous") {
      const emailed = "emailed" in result && result.emailed;
      const emailError = "emailError" in result ? result.emailError : null;
      onBooked({
        title: "Rendez-vous confirmé",
        subtitle: emailed
          ? `${name || "Patient"} a reçu le mail de confirmation.`
          : `${name || "Patient"} est bien dans l'agenda.${emailError ? ` ${emailError}` : " Aucun e-mail n'a pu partir."}`,
      });
      return;
    }
    onBooked({ title: "Créneau enregistré", subtitle: kindLabel(slotKind, false) });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={onClose}>
      <form
        className="w-full max-w-md rounded-[28px] bg-[#12141A] p-5"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          setPending(true);
          void save(event.currentTarget, false)
            .catch((error) => toast.error(error instanceof Error ? error.message : "Créneau impossible"))
            .finally(() => setPending(false));
        }}
      >
        <h2 className="text-xl font-extrabold">Ajouter un créneau</h2>
        <div className="mt-4 grid gap-3">
          <label className="text-sm text-[#B5BAC6]">
            Date
            <input name="date" type="date" defaultValue={iso} required className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-[#B5BAC6]">
              Début
              <input name="start" type="time" defaultValue={start === "24:00" ? "23:30" : start} required className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2" />
            </label>
            <label className="text-sm text-[#B5BAC6]">
              Fin
              <input name="end" type="time" defaultValue={end === "24:00" ? "23:59" : end} required className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2" />
            </label>
          </div>
          <label className="text-sm text-[#B5BAC6]">
            Type
            <select name="kind" value={kind} onChange={(event) => setKind(event.target.value as SlotKind)} className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2">
              <option value="disponible">Disponible</option>
              <option value="rendez_vous">Rendez-vous</option>
              <option value="formation">Formation</option>
              <option value="indisponible">Indisponible</option>
            </select>
          </label>
          {kind === "rendez_vous" ? (
            <>
              <label className="text-sm text-[#B5BAC6]">
                Patient
                <select
                  name="clientId"
                  value={creating ? "__new" : clientId}
                  onChange={(event) => {
                    if (event.target.value === "__new") {
                      setCreating(true);
                      setClientId("");
                      return;
                    }
                    setCreating(false);
                    setClientId(event.target.value);
                  }}
                  className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2"
                >
                  <option value="">Choisir un patient</option>
                  {list.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patientLabel(patient)}
                    </option>
                  ))}
                  <option value="__new">Créer un nouveau patient</option>
                </select>
              </label>
              {creating ? (
                <div className="grid gap-2 rounded-2xl bg-[#1E2130] p-3">
                  <input name="first_name" placeholder="Prénom" className="rounded-xl bg-[#12141A] px-3 py-2 text-sm" />
                  <input name="last_name" placeholder="Nom" className="rounded-xl bg-[#12141A] px-3 py-2 text-sm" />
                  <input name="email" type="email" required placeholder="E-mail" className="rounded-xl bg-[#12141A] px-3 py-2 text-sm" />
                </div>
              ) : null}
            </>
          ) : null}
          <label className="text-sm text-[#B5BAC6]">
            Format
            <select name="format" defaultValue={format} className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2">
              <option value="visio">Visio</option>
              <option value="presentiel">Présentiel</option>
            </select>
          </label>
          <label className="text-sm text-[#B5BAC6]">
            Lieu
            <input name="location" defaultValue={defaultLocation} placeholder="Visio ou ville" className="mt-1 w-full rounded-2xl bg-[#1E2130] px-3 py-2" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input name="weekly" type="checkbox" /> Récurrence hebdomadaire
          </label>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="h-11 rounded-full px-4 text-sm font-bold">
            Annuler
          </button>
          {kind === "rendez_vous" ? (
            <button
              type="button"
              disabled={pending}
              className="h-11 rounded-full bg-[#F4F5F7] px-5 text-sm font-extrabold text-[#07080B]"
              onClick={(event) => {
                const form = event.currentTarget.form;
                if (!form) return;
                setPending(true);
                void save(form, true)
                  .catch((error) => toast.error(error instanceof Error ? error.message : "Envoi impossible"))
                  .finally(() => setPending(false));
              }}
            >
              Avertir le patient
            </button>
          ) : null}
          <button type="submit" disabled={pending} className="h-11 rounded-full bg-[#7C83FF] px-5 text-sm font-extrabold text-[#070b1f]">
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
