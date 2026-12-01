const LESSON_TITLE = "Reformuler un brief client";
const LESSON_BODY =
  "Avant d’écrire, relisez la demande. Notez l’objectif, le public, et ce qui est hors sujet. Une phrase claire vaut mieux qu’un paragraphe trop long.";

function Phone({
  label,
  dys,
}: {
  label: string;
  dys?: boolean;
}) {
  return (
    <div
      className={`relative w-[200px] shrink-0 rounded-[36px] border border-white/15 bg-[#111827] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:w-[220px] ${
        dys ? "rotate-[6deg]" : "-rotate-[7deg]"
      }`}
    >
      <div className={`overflow-hidden rounded-[28px] ${dys ? "bg-[#F4EFE4]" : "bg-white"}`}>
        <div className="flex items-center justify-between px-4 pb-1 pt-3">
          <span className={`h-1.5 w-16 rounded-full ${dys ? "bg-[#C9B99A]" : "bg-neutral-200"}`} />
          <span className={`text-[10px] font-medium ${dys ? "text-[#5C4A32]" : "text-neutral-400"}`}>{label}</span>
        </div>
        <div className="px-4 pb-5 pt-2">
          <p
            className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${dys ? "text-[#8A6A32]" : "text-[#6E5BFF]"}`}
          >
            Module · exemple
          </p>
          <h3
            className={`mt-2 font-semibold leading-snug text-[#0B0F1E] ${dys ? "text-[17px] tracking-[0.04em]" : "text-[15px]"}`}
            style={dys ? { fontFamily: "OpenDyslexic, Atkinson Hyperlegible, sans-serif", lineHeight: 1.7 } : undefined}
          >
            {LESSON_TITLE}
          </h3>
          <p
            className={`mt-3 text-[#2A3148] ${dys ? "text-[14px] tracking-[0.06em]" : "text-[12px] leading-relaxed"}`}
            style={
              dys
                ? { fontFamily: "OpenDyslexic, Atkinson Hyperlegible, sans-serif", lineHeight: 1.85, wordSpacing: "0.18em" }
                : undefined
            }
          >
            {LESSON_BODY}
          </p>
          <div className={`mt-4 rounded-2xl px-3 py-2 text-[11px] ${dys ? "bg-[#E8DCC4] text-[#4A3A22]" : "bg-[#EEF1FF] text-[#3A3480]"}`}>
            Quiz · flashcards · jeux
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlateformeLmsPhones() {
  return (
    <div className="relative flex min-h-[420px] items-center justify-center gap-2 sm:gap-6">
      <Phone label="Mode habituel" />
      <Phone label="Mode DYS" dys />
    </div>
  );
}
