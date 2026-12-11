import {
  type PipelineStepId,
  pipelineStepsFor,
  type PipelineKind,
} from "@/lib/training-courses/proposal-pipeline";
import { CARD } from "./chrome";

export function StatusStepper({
  current,
  todo,
  kind = "cocreate",
}: {
  current: PipelineStepId;
  todo: string;
  kind?: PipelineKind;
}) {
  const steps = pipelineStepsFor(kind);
  const idx = Math.max(0, steps.findIndex((s) => s.id === current));
  return (
    <div className={`${CARD} flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between`}>
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((step, i) => {
          const done = i < idx;
          const active = i === idx;
          return (
            <li key={step.id} className="flex items-center gap-2">
              {i > 0 ? (
                <span
                  className="h-px w-5 sm:w-8"
                  style={{ background: i <= idx ? "#6BE39B" : "#2A3358" }}
                />
              ) : null}
              <span className="inline-flex items-center gap-1.5 text-[13.5px]">
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
                  style={{
                    background: done || active ? (active && !done ? "#6E5BFF" : "#6BE39B") : "transparent",
                    color: done || active ? "#0A0F1E" : "#8F98B8",
                    border: done || active ? "none" : "1px solid #3A456C",
                  }}
                >
                  {done ? "✓" : ""}
                </span>
                <span style={{ color: done || active ? "#EEF0F8" : "#8F98B8", fontWeight: active ? 700 : 500 }}>
                  {step.label}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-[13.5px] text-[#8F98B8]">
        <span className="font-semibold text-[#C9C2FF]">À faire : </span>
        {todo}
      </p>
    </div>
  );
}
