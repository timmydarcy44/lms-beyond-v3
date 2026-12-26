"use client";

import { useMemo, useState } from "react";
import { Clock, X } from "lucide-react";
import { toast } from "sonner";

import { createPraticienAgendaSlot } from "@/app/dashboard/expert/space-actions";
import { CarePillGroup } from "@/components/praticien/ui/pill-group";
import { CareSegmented } from "@/components/praticien/ui/segmented";
import {
  addDaysYmdLocal,
  BUFFER_PRESETS,
  clampBufferMin,
  clampSessionDuration,
  maxWeeklyUntil,
  minutesToHm,
  occurrenceDates,
  SESSION_DURATION_PRESETS,
  splitSessionsFromTimes,
} from "@/lib/praticien/session-split";
import type { SlotFormat, SlotKind } from "@/lib/expert/space-model";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { value: 1, label: "L" },
  { value: 2, label: "M" },
  { value: 3, label: "M" },
  { value: 4, label: "J" },
  { value: 5, label: "V" },
  { value: 6, label: "S" },
  { value: 0, label: "D" },
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatLongDate(ymd: string) {
  const date = new Date(`${ymd}T12:00:00`);
  const raw = date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function fieldClass() {
  return "h-[50px] w-full rounded-[14px] border border-[#2E2830] bg-[#1B171D] px-3 text-sm font-semibold text-[#F4EEF1] outline-none focus:border-[#E9B8C2] focus:ring-4 focus:ring-[rgba(233,184,194,0.18)]";
}

export function PraticienSlotModal({
  date,
  start,
  end,
  format,
  sessionDurationMin,
  bufferMin,
  cabinetAddress,
  reservedCount = 0,
  parentId,
  onClose,
  onSaved,
}: {
  date: Date;
  start: string;
  end: string;
  format: SlotFormat;
  sessionDurationMin: number;
  bufferMin: number;
  cabinetAddress?: string | null;
  reservedCount?: number;
  parentId?: string | null;
  onClose: () => void;
  onSaved: (result: { title: string; subtitle?: string }) => void;
}) {
  const initialYmd = toIsoDate(date);
  const [kind, setKind] = useState<"disponible" | "indisponible">("disponible");
  const [ymd, setYmd] = useState(initialYmd);
  const [startTime, setStartTime] = useState(start === "24:00" ? "23:30" : start);
  const [endTime, setEndTime] = useState(end === "24:00" ? "23:59" : end);
  const durationDefault = clampSessionDuration(sessionDurationMin);
  const [durationPreset, setDurationPreset] = useState<number | "autre">(
    SESSION_DURATION_PRESETS.includes(durationDefault as (typeof SESSION_DURATION_PRESETS)[number]) ? durationDefault : "autre",
  );
  const [customDuration, setCustomDuration] = useState(durationDefault);
  const [buffer, setBuffer] = useState(clampBufferMin(bufferMin));
  const [slotFormat, setSlotFormat] = useState<SlotFormat>(format === "presentiel" || format === "both" ? format : "visio");
  const [location, setLocation] = useState(cabinetAddress?.trim() || "");
  const [weekly, setWeekly] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([date.getDay()]);
  const [until, setUntil] = useState(addDaysYmdLocal(initialYmd, 28));
  const [pending, setPending] = useState(false);

  const duration = durationPreset === "autre" ? clampSessionDuration(customDuration) : durationPreset;
  const unavailable = kind === "indisponible";
  const preview = useMemo(
    () => splitSessionsFromTimes(startTime, endTime, duration, buffer),
    [startTime, endTime, duration, buffer],
  );
  const dates = weekly ? occurrenceDates(ymd, until, weekdays.length ? weekdays : [new Date(`${ymd}T12:00:00`).getDay()]) : [ymd];
  const sessionCount = unavailable ? dates.length : preview.sessions.length * dates.length;
  const canSave = unavailable ? Boolean(ymd && startTime && endTime) : preview.sessions.length > 0;
  const spanMin = Math.max(1, (() => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    return eh * 60 + em - (sh * 60 + sm);
  })());

  const summary =
    unavailable
      ? `Indisponible de ${startTime} à ${endTime}.`
      : preview.sessions.length === 0
        ? "Le créneau est plus court qu’une séance."
        : `${preview.sessions.length} séances de ${duration} min, dernière séance ${
            preview.lastStartMin != null ? minutesToHm(preview.lastStartMin) : "—"
          } – ${preview.lastEndMin != null ? minutesToHm(preview.lastEndMin) : "—"}${
            preview.remainderMin > 0 ? `, ${preview.remainderMin} min libres en fin` : ""
          }.`;

  const save = async () => {
    setPending(true);
    try {
      const result = await createPraticienAgendaSlot({
        date: ymd,
        start: startTime,
        end: endTime,
        format: slotFormat,
        kind: kind as SlotKind,
        location: slotFormat === "visio" ? "Visio" : location,
        weekly,
        weekdays: weekly ? weekdays : [new Date(`${ymd}T12:00:00`).getDay()],
        weeklyUntil: weekly ? until : ymd,
        sessionDurationMin: duration,
        bufferMin: buffer,
        parentId: parentId ?? null,
      });
      if (!result.ok) throw new Error(result.error ?? "Créneau impossible");
      const reserved = "reservedCount" in result ? result.reservedCount ?? 0 : reservedCount;
      onSaved({
        title: unavailable ? "Indisponibilité enregistrée" : "Créneau enregistré",
        subtitle: reserved
          ? `${reserved} séance${reserved > 1 ? "s" : ""} déjà réservée${reserved > 1 ? "s" : ""} ne seront pas modifiées.`
          : undefined,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Créneau impossible");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="praticien-slot-title"
        className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-[32px] bg-[#141116] p-6 text-[#F4EEF1] shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#E9B8C2]/15 text-[#E9B8C2]">
              <Clock className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 id="praticien-slot-title" className="text-xl font-extrabold tracking-tight">
                Ajouter un créneau
              </h2>
              <p className="mt-1 text-sm text-[#A79AA3]">Vos disponibilités sont découpées en séances automatiquement.</p>
            </div>
          </div>
          <button type="button" aria-label="Fermer" onClick={onClose} className="rounded-full p-2 text-[#A79AA3] hover:bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <CareSegmented
            label="Type"
            value={kind}
            onChange={setKind}
            options={[
              { value: "disponible", label: "Disponible", leading: "●" },
              { value: "indisponible", label: "Indisponible" },
            ]}
          />

          <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
            <label className="text-xs font-bold uppercase tracking-[0.12em] text-[#A79AA3]">
              Date
              <span className="relative mt-1 block">
                <span className="pointer-events-none absolute inset-0 flex items-center px-3 text-sm font-semibold text-[#F4EEF1]">
                  {formatLongDate(ymd)}
                </span>
                <input className={cn(fieldClass(), "text-transparent caret-transparent")} type="date" value={ymd} onChange={(event) => setYmd(event.target.value)} />
              </span>
            </label>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#A79AA3]">Horaires</p>
              <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input className={fieldClass()} type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} aria-label="Début" />
                <span className="text-[#A79AA3]" aria-hidden>
                  →
                </span>
                <input className={fieldClass()} type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} aria-label="Fin" />
              </div>
            </div>
          </div>

          {unavailable ? null : (
            <>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#A79AA3]">Durée d’une séance</p>
                <CarePillGroup
                  label="Durée d’une séance"
                  value={durationPreset}
                  onChange={setDurationPreset}
                  options={[
                    ...SESSION_DURATION_PRESETS.map((item) => ({ value: item as number | "autre", label: `${item} min` })),
                    { value: "autre" as const, label: "Autre" },
                  ]}
                />
                {durationPreset === "autre" ? (
                  <input
                    className={cn(fieldClass(), "mt-2 max-w-[140px]")}
                    type="number"
                    min={15}
                    max={240}
                    step={5}
                    value={customDuration}
                    onChange={(event) => setCustomDuration(Number(event.target.value))}
                    aria-label="Durée personnalisée en minutes"
                  />
                ) : null}
              </div>
              <div>
                <div className="mb-2 flex items-end justify-between gap-3">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#A79AA3]">Temps entre deux séances</p>
                  <p className="text-xs text-[#A79AA3]">pause, notes, aération</p>
                </div>
                <CarePillGroup
                  label="Temps entre deux séances"
                  value={buffer}
                  onChange={setBuffer}
                  options={BUFFER_PRESETS.map((item) => ({ value: item, label: item === 0 ? "Aucun" : `${item} min` }))}
                />
              </div>
              <div className="rounded-[22px] border border-[#E9B8C2]/20 bg-[#E9B8C2]/[0.07] p-4">
                {preview.sessions.length ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm font-extrabold">
                        {preview.sessions.length} séance{preview.sessions.length > 1 ? "s" : ""} de {duration} min
                      </p>
                      <p className="text-right text-xs text-[#A79AA3]">
                        dernière séance : {minutesToHm(preview.lastStartMin ?? 0)} – {minutesToHm(preview.lastEndMin ?? 0)}
                        {preview.remainderMin > 0 ? ` · ${preview.remainderMin} min libres en fin` : null}
                      </p>
                    </div>
                    <p className="sr-only">{summary}</p>
                    <div className="mt-3 flex h-12 overflow-hidden rounded-[16px]" aria-hidden>
                      {preview.sessions.map((session, index) => {
                        const width = ((session.endMin - session.startMin) / spanMin) * 100;
                        const gap =
                          index < preview.sessions.length - 1
                            ? (buffer / spanMin) * 100
                            : 0;
                        return (
                          <div key={`${session.startMin}-${index}`} className="flex min-w-0" style={{ width: `${width + gap}%` }}>
                            <div className="flex min-w-0 flex-1 items-end rounded-[12px] bg-[#E9B8C2] px-2 py-1.5 text-[11px] font-extrabold text-[#2A1D24]">
                              {minutesToHm(session.startMin)}
                            </div>
                            {gap > 0 ? <div className="care-hatched mx-0.5 min-w-[6px] flex-none rounded-sm" style={{ width: `${Math.max(6, (buffer / spanMin) * 100)}%` }} /> : null}
                          </div>
                        );
                      })}
                      {preview.remainderMin > 0 ? (
                        <div
                          className="ml-0.5 rounded-[12px] border border-dashed border-[#E9B8C2]/50"
                          style={{ width: `${(preview.remainderMin / spanMin) * 100}%` }}
                        />
                      ) : null}
                    </div>
                  </>
                ) : (
                  <p className="text-sm font-semibold text-[#E9B8C2]">{summary}</p>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#A79AA3]">Format</p>
                <CareSegmented
                  label="Format"
                  value={slotFormat}
                  onChange={setSlotFormat}
                  options={[
                    { value: "visio", label: "Visio" },
                    { value: "presentiel", label: "Cabinet" },
                    { value: "both", label: "Les deux" },
                  ]}
                />
                <div className="mt-3 grid gap-2">
                  {slotFormat === "visio" || slotFormat === "both" ? (
                    <p className={cn(fieldClass(), "flex items-center text-[#A79AA3]")}>+ Lien visio généré automatiquement</p>
                  ) : null}
                  {slotFormat === "presentiel" || slotFormat === "both" ? (
                    <input
                      className={fieldClass()}
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="Adresse du cabinet"
                      aria-label="Lieu"
                    />
                  ) : null}
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={weekly}
              onClick={() => setWeekly((current) => !current)}
              className="flex items-center gap-2 text-sm font-extrabold"
            >
              <span className={cn("relative h-6 w-11 rounded-full", weekly ? "bg-[#E9B8C2]" : "bg-[#2E2830]")}>
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition", weekly ? "left-5" : "left-0.5")} />
              </span>
              Répéter chaque semaine
            </button>
            {weekly ? (
              <>
                <div role="group" aria-label="Jours de la semaine" className="flex gap-1">
                  {WEEKDAYS.map((day) => {
                    const on = weekdays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setWeekdays((current) =>
                            current.includes(day.value) ? current.filter((item) => item !== day.value) : [...current, day.value],
                          )
                        }
                        className={cn(
                          "h-8 w-8 rounded-full text-xs font-extrabold",
                          on ? "bg-[#E9B8C2] text-[#2A1D24]" : "bg-[#1B171D] text-[#A79AA3]",
                        )}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
                <label className="flex items-center gap-2 text-sm text-[#A79AA3]">
                  jusqu’au
                  <input
                    className={cn(fieldClass(), "w-[11.5rem]")}
                    type="date"
                    min={ymd}
                    max={maxWeeklyUntil(ymd)}
                    value={until}
                    onChange={(event) => setUntil(event.target.value)}
                  />
                </label>
              </>
            ) : null}
          </div>
          {reservedCount > 0 ? (
            <p className="text-sm text-[#E9B8C2]">
              {reservedCount} séance{reservedCount > 1 ? "s" : ""} déjà réservée{reservedCount > 1 ? "s" : ""} ne seront pas modifiées.
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-11 rounded-full px-5 text-sm font-extrabold text-[#F4EEF1]">
            Annuler
          </button>
          <button
            type="button"
            disabled={pending || !canSave}
            onClick={() => void save()}
            className="h-11 rounded-full bg-gradient-to-b from-[#E9B8C2] to-[#D99AA8] px-5 text-sm font-extrabold text-[#2A1D24] disabled:opacity-40"
          >
            {unavailable
              ? "Enregistrer"
              : `Enregistrer ${sessionCount} séance${sessionCount > 1 ? "s" : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}

