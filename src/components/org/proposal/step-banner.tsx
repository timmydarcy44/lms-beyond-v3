import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    n: 1,
    title: "Proposition",
    hint: "Vous validez le programme ou demandez une modification.",
  },
  {
    n: 2,
    title: "Acceptation",
    hint: "Vous confirmez la formation. Ce n’est pas un devis.",
  },
  {
    n: 3,
    title: "Devis",
    hint: "Obligatoire : seul le devis fait foi pour le tarif.",
  },
  {
    n: 4,
    title: "Convention",
    hint: "Envoyée après accord sur le devis.",
  },
] as const;

export function StepBanner({
  current,
  acceptSlot,
}: {
  current: 1 | 2 | 3 | 4;
  acceptSlot?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-[#0E1230] px-6 py-7 text-white sm:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#6E5BFF]">
            Formation sur mesure
          </p>
          <h2 className="mt-2 text-[28px] font-extrabold tracking-[-0.8px]">
            Proposition, puis devis, puis convention
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map((step) => {
              const active = step.n === current;
              const done = step.n < current;
              return (
                <li key={step.n} className="flex gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
                      active
                        ? "bg-[#F2CF6B] text-[#3A2800]"
                        : done
                          ? "bg-[#6BE39B] text-[#0A0F1E]"
                          : "bg-white/10 text-white",
                    )}
                  >
                    {step.n}
                  </span>
                  <div>
                    <p
                      className={cn(
                        "text-[15px] font-extrabold",
                        active ? "text-[#F2CF6B]" : done ? "text-[#6BE39B]" : "text-white",
                      )}
                    >
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[13px] text-white/60">{step.hint}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        {acceptSlot ? <div className="shrink-0">{acceptSlot}</div> : null}
      </div>
    </section>
  );
}
