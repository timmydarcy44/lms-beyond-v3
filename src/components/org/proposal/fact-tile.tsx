import type { LucideIcon } from "lucide-react";

export function FactTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string | null;
}) {
  return (
    <article className="rounded-[32px] bg-white p-5">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#6E5BFF] text-white">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 text-[13px] font-semibold text-[#5B6380]">{label}</p>
      <p className="mt-1 text-[22px] font-extrabold tracking-[-0.4px] text-[#0E1230]">{value}</p>
      {hint ? <p className="mt-1 text-[13px] text-[#5B6380]">{hint}</p> : null}
    </article>
  );
}
