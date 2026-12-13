"use client";

import { useId, useState, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { findSoftSkillReferential } from "@/lib/soft-skills/referential";

type Props = {
  skill: string;
  children: ReactNode;
  className?: string;
};

export function SoftSkillHoverTip({ skill, children, className }: Props) {
  const entry = findSoftSkillReferential(skill);
  const tipId = useId();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  if (!entry) {
    return <span className={className}>{children}</span>;
  }

  function move(event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) {
    if ("clientX" in event && typeof event.clientX === "number" && event.clientX > 0) {
      const x = Math.min(event.clientX + 14, window.innerWidth - 280);
      const y = Math.min(event.clientY + 16, window.innerHeight - 140);
      setPos({ x: Math.max(8, x), y: Math.max(8, y) });
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setPos({ x: Math.min(rect.left, window.innerWidth - 280), y: rect.bottom + 8 });
  }

  return (
    <span
      className={className}
      onMouseEnter={move}
      onMouseMove={move}
      onMouseLeave={() => setPos(null)}
      onFocus={move}
      onBlur={() => setPos(null)}
      tabIndex={0}
      aria-describedby={pos ? tipId : undefined}
      style={{ cursor: "help" }}
    >
      {children}
      {pos && typeof document !== "undefined"
        ? createPortal(
            <span
              id={tipId}
              role="tooltip"
              className="pointer-events-none fixed z-[80] w-[min(260px,calc(100vw-16px))] rounded-xl border border-black/10 bg-[#0B1220] px-3 py-2.5 text-left shadow-[0_12px_40px_rgba(0,0,0,0.28)]"
              style={{ left: pos.x, top: pos.y }}
            >
              <span className="block text-[11px] font-semibold text-white">{entry.title}</span>
              <span className="mt-1 block text-[12px] leading-snug text-white/75">{entry.definition}</span>
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
