"use client";

import { cn } from "@/lib/utils";

export function CarePillGroup<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-10 rounded-full px-3.5 text-sm font-extrabold transition",
              active ? "bg-[#E9B8C2] text-[#2A1D24]" : "bg-[#1B171D] text-[#F4EEF1] ring-1 ring-[#2E2830]",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
