import type { SessionSlot } from "@/lib/training-courses/surmesure-planning";
import { halfDayHoursLabel } from "@/lib/training-courses/proposal-view";

export function DayColumn({
  day,
  slots,
  durationRaw,
}: {
  day: number;
  slots: SessionSlot[];
  durationRaw: string | null | undefined;
}) {
  const hours = halfDayHoursLabel(durationRaw);
  const firstTitle = slots.flatMap((s) => s.sections.map((sec) => sec.title)).filter(Boolean)[0];

  return (
    <article className="rounded-[28px] bg-[#F4F3FA] p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#6E5BFF] text-sm font-extrabold text-white">
          {day}
        </span>
        <div>
          <p className="text-[18px] font-extrabold text-[#0E1230]">Jour {day}</p>
          {firstTitle ? (
            <p className="text-[13px] text-[#5B6380]">{firstTitle}</p>
          ) : null}
        </div>
      </div>
      <div className="space-y-3">
        {slots.map((slot) => {
          const title = slot.sections[0]?.title;
          const bullets = slot.sections
            .flatMap((section) => section.chapters.map((chapter) => chapter.title))
            .filter(Boolean)
            .slice(0, 3);
          return (
            <div key={slot.label} className="rounded-[22px] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#6E5BFF]/12 px-3 py-1 text-[12px] font-extrabold uppercase tracking-wide text-[#6E5BFF]">
                  {slot.part === "matin" ? "Matin" : "Après-midi"}
                </span>
                {hours ? <span className="text-[13px] font-semibold text-[#5B6380]">{hours}</span> : null}
              </div>
              {title ? (
                <p className="mt-3 text-[16px] font-extrabold text-[#0E1230]">{title}</p>
              ) : (
                <p className="mt-3 text-[15px] text-[#5B6380]">À préciser avec vous.</p>
              )}
              {bullets.length ? (
                <ul className="mt-2 space-y-1">
                  {bullets.map((item) => (
                    <li key={item} className="flex gap-2 text-[15px] text-[#5B6380]">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#6E5BFF]" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </article>
  );
}
