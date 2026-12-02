import type { QualiopiCriterion } from "@/lib/training-courses/qualiopi-completeness";
import { CARD, FOCUS, LINK } from "./chrome";

export function QualiopiChecklist({
  criteria,
  onComplete,
}: {
  criteria: QualiopiCriterion[];
  onComplete: (item: QualiopiCriterion) => void;
}) {
  const done = criteria.filter((c) => c.done).length;
  const ratio = criteria.length ? done / criteria.length : 0;
  return (
    <section className={CARD}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[16px] font-extrabold text-[#EEF0F8]">Complétude Qualiopi</h2>
        <p className="text-[13.5px] font-semibold text-[#8F98B8]">
          {done} / {criteria.length}
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0D1328]">
        <div
          className="h-full rounded-full bg-[#F2CF6B]"
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <ul className="mt-4 space-y-2.5">
        {criteria.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-2 text-[13.5px]">
            <span className="inline-flex items-center gap-2">
              <span style={{ color: item.done ? "#6BE39B" : "#F2CF6B" }}>
                {item.done ? "✓" : "!"}
              </span>
              <span className={item.done ? "text-[#EEF0F8]" : "text-[#F2CF6B]"}>{item.label}</span>
            </span>
            {item.done ? null : (
              <button type="button" className={`${LINK} ${FOCUS}`} onClick={() => onComplete(item)}>
                Compléter
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
