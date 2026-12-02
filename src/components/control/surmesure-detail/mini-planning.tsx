import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { sectionColor } from "@/lib/training-courses/section-colors";
import type { SessionSlot } from "@/lib/training-courses/surmesure-planning";
import { CARD, FOCUS, LINK } from "./chrome";

export function MiniPlanning({
  slots,
  sections,
  onOpenDetail,
}: {
  slots: SessionSlot[];
  sections: TrainingProgramSection[];
  onOpenDetail: () => void;
}) {
  const days = [...new Set(slots.map((s) => s.day))].sort((a, b) => a - b);
  const used = new Set<number>();
  slots.forEach((slot) => slot.sectionIndexes.forEach((i) => used.add(i)));

  return (
    <section className={CARD}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-extrabold">Planning</h2>
        <button type="button" className={`${LINK} ${FOCUS}`} onClick={onOpenDetail}>
          Voir le détail →
        </button>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr_1fr] items-center gap-x-2 gap-y-1.5 text-[12px] text-[#8F98B8]">
        <span />
        <span className="text-center">Matin</span>
        <span className="text-center">Après-midi</span>
        {days.map((day) => {
          const matin = slots.find((s) => s.day === day && s.part === "matin");
          const apres = slots.find((s) => s.day === day && s.part === "apres_midi");
          return (
            <span key={day} className="contents">
              <span className="pr-1 text-[#8F98B8]">Jour {day}</span>
              <HalfCell slot={matin} />
              <HalfCell slot={apres} />
            </span>
          );
        })}
      </div>
      <ul className="mt-4 space-y-1 text-[12.5px] text-[#8F98B8]">
        {sections.map((section, index) =>
          used.has(index) ? (
            <li key={section.id} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm" style={{ background: sectionColor(index) }} />
              <span>
                {index + 1} · {section.title}
              </span>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function HalfCell({ slot }: { slot?: SessionSlot }) {
  const idx = slot?.sectionIndexes[0];
  const color = idx != null ? sectionColor(idx) : "#1E2747";
  return (
    <span
      className="h-3.5 rounded-md"
      style={{ background: idx != null ? color : "#1E2747", opacity: idx != null ? 0.9 : 0.5 }}
    />
  );
}
