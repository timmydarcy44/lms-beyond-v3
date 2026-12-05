import { matchColor } from "@/lib/offres/offer-match-display";
import { cn } from "@/lib/utils";

export function MatchRing({
  percent,
  size = 58,
  className,
}: {
  percent: number;
  size?: number;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const color = matchColor(clamped);
  const inner = Math.round(size * 0.72);
  return (
    <div
      role="img"
      aria-label={`Matching ${clamped} %`}
      className={cn("relative shrink-0 rounded-full", className)}
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} ${clamped}%, #1C2443 ${clamped}%)`,
      }}
    >
      <div
        className="absolute inset-0 m-auto flex items-center justify-center rounded-full bg-[#0B1022] text-[#F2F4FA]"
        style={{ width: inner, height: inner, fontSize: size >= 56 ? 17 : 13, fontWeight: 800 }}
      >
        {clamped}%
      </div>
    </div>
  );
}
