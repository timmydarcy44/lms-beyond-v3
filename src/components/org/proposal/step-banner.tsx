import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: 1, title: "Vous acceptez", hint: "Et on clôture cette étape." },
  { n: 2, title: "Vous signez la convention", hint: "On vous l’envoie sous 48 h." },
  { n: 3, title: "On fixe les dates", hint: "Ensemble, selon votre planning." },
] as const;

export function StepBanner({
  current,
  acceptSlot,
}: {
  current: 1 | 2 | 3;
  acceptSlot?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-[#0E1230] px-6 py-7 text-white sm:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-[28px] font-extrabold tracking-[-0.8px]">Et ensuite ? 3 étapes simples</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => {
              const active = step.n === current;
              return (
                <li key={step.n} className="flex gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
                      active ? "bg-[#F2CF6B] text-[#3A2800]" : "bg-white/10 text-white",
                    )}
                  >
                    {step.n}
                  </span>
                  <div>
                    <p className={cn("text-[15px] font-extrabold", active ? "text-[#F2CF6B]" : "text-white")}>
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
