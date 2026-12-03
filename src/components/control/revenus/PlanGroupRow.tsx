"use client";

import { formatEuro } from "@/lib/business-plan/compute";

export function PlanGroupRow({
  title,
  count,
  color,
  icon,
  open,
  onToggle,
  totals,
  months,
  highlight,
  children,
}: {
  title: string;
  count: number;
  color: string;
  icon: string;
  open: boolean;
  onToggle: () => void;
  totals: number[];
  months: string[];
  highlight?: string[];
  children: React.ReactNode;
}) {
  return (
    <>
      <tr className="border-t border-[#1E2747]">
        <td className="sticky left-0 z-10 bg-[#111831] px-3 py-2">
          <button type="button" onClick={onToggle} className="flex items-center gap-2 text-left">
            <span className="text-[#8F98B8]">{open ? "▾" : "▸"}</span>
            <span className="grid h-7 w-7 place-items-center rounded-lg text-xs" style={{ background: `${color}22`, color }}>
              {icon}
            </span>
            <span className="font-extrabold" style={{ color }}>
              {title}
            </span>
            <span className="text-[12px] text-[#8F98B8]">{count}</span>
          </button>
        </td>
        {months.map((month, index) => (
          <td
            key={month}
            className="w-[100px] whitespace-nowrap px-2 py-2 text-right text-sm font-extrabold"
            style={{ color, background: highlight?.includes(month) ? "#FF6B7D14" : undefined }}
          >
            {formatEuro(totals[index] ?? 0)}
          </td>
        ))}
        <td className="whitespace-nowrap px-3 py-2 text-right font-extrabold" style={{ color }}>
          {formatEuro(totals.reduce((sum, value) => sum + value, 0))}
        </td>
      </tr>
      {open ? children : null}
    </>
  );
}
