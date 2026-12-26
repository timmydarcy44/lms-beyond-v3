"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function CareDarkSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-[50px] min-w-[7.5rem] rounded-[14px] border-[#2E2830] bg-[#1B171D] px-3 text-sm font-bold text-[#F4EEF1] shadow-none focus-visible:border-[#E9B8C2] focus-visible:ring-[4px] focus-visible:ring-[rgba(233,184,194,0.18)]",
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="border-[#2E2830] bg-[#1B171D] text-[#F4EEF1]">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="focus:bg-[#E9B8C2]/20 focus:text-[#F4EEF1]">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
