import { cn } from "@/lib/utils";

export function SkillSegmentBar({
  have,
  total,
  className,
}: {
  have: number;
  total: number;
  className?: string;
}) {
  const count = Math.max(total, 0);
  return (
    <div className={cn("flex flex-wrap gap-[3px]", className)} aria-hidden={count === 0}>
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={`seg-${index}`}
          className={cn(
            "h-[6px] w-[14px] rounded-[2px]",
            index < have ? "bg-[#6BE39B]" : "bg-[#2A3358]",
          )}
        />
      ))}
    </div>
  );
}
