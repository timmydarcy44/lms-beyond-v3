"use client";

import { cn } from "@/lib/utils";

export function CareSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; leading?: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[18px] bg-[#1B171D] p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-11 flex-1 items-center justify-center gap-2 rounded-[14px] px-3 text-sm font-extrabold transition",
              active ? "bg-[#E9B8C2] text-[#2A1D24]" : "text-[#A79AA3]",
            )}
          >
            {option.leading ? <span aria-hidden>{option.leading}</span> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
