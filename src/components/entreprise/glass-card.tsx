"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

function useOpaqueGlass() {
  const [opaque, setOpaque] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-transparency: reduce)");
    const sync = () => {
      const css = typeof CSS !== "undefined" && "supports" in CSS;
      const blurOk = css ? CSS.supports("backdrop-filter", "blur(24px)") || CSS.supports("-webkit-backdrop-filter", "blur(24px)") : true;
      setOpaque(reduced.matches || !blurOk);
    };
    sync();
    reduced.addEventListener("change", sync);
    return () => reduced.removeEventListener("change", sync);
  }, []);
  return opaque;
}

/** Cartes verre — réservées à Analyse d’équipe. */
export function GlassCard({
  children,
  className,
  radius = 28,
  inset = false,
  style,
}: {
  children: ReactNode;
  className?: string;
  radius?: 24 | 28;
  inset?: boolean;
  style?: CSSProperties;
}) {
  const opaque = useOpaqueGlass();
  const blur = !inset && !opaque;
  return (
    <div
      className={cn("relative text-white", className)}
      style={{
        borderRadius: radius,
        background: inset
          ? "rgba(255,255,255,.05)"
          : opaque
            ? "rgba(32,44,120,.92)"
            : "rgba(255,255,255,.07)",
        border: inset ? "1px solid rgba(255,255,255,.08)" : "1px solid rgba(255,255,255,.13)",
        boxShadow: inset ? "none" : "inset 0 1px 0 rgba(255,255,255,.12)",
        backdropFilter: blur ? "blur(24px)" : undefined,
        WebkitBackdropFilter: blur ? "blur(24px)" : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
