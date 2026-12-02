import type { SessionSlot } from "@/lib/training-courses/surmesure-planning";

export function sectionDayTag(sectionIndex: number, slots: SessionSlot[]): string {
  const n = sectionIndex + 1;
  const hits = slots.filter((slot) => slot.sectionIndexes.includes(sectionIndex));
  if (!hits.length) return `SECTION ${n}`;
  const days = [...new Set(hits.map((h) => h.day))].sort((a, b) => a - b);
  const parts = [...new Set(hits.map((h) => h.part))];
  const dayBit =
    days.length === 1 ? `JOUR ${days[0]}` : `JOURS ${days.join(" ET ")}`;
  const partBit =
    parts.length === 1 ? (parts[0] === "matin" ? " (MATIN)" : " (APRÈS-MIDI)") : "";
  return `SECTION ${n} · ${dayBit}${partBit}`;
}
