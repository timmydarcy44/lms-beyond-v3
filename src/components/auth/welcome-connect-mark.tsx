"use client";

import { useEffect, useState } from "react";

const FILL_MS = 1800;

export function WelcomeConnectBar({
  reducedMotion,
  onComplete,
}: {
  reducedMotion: boolean;
  onComplete?: () => void;
}) {
  const [fill, setFill] = useState(reducedMotion ? 100 : 6);

  useEffect(() => {
    if (reducedMotion) {
      setFill(100);
      onComplete?.();
      return;
    }
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / FILL_MS);
      const eased = 1 - (1 - t) ** 3;
      setFill(6 + eased * 94);
      if (t < 1) {
        frame = window.requestAnimationFrame(tick);
        return;
      }
      onComplete?.();
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [reducedMotion, onComplete]);

  return (
    <div className="flex flex-col items-center" style={{ gap: 14 }}>
      <div
        className="h-[7px] w-[168px] overflow-hidden rounded-full bg-white/12"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fill)}
        aria-label="Connexion"
      >
        <div
          className="h-full rounded-full bg-white"
          style={{ width: `${fill}%` }}
        />
      </div>
      <p className="text-[15px] font-semibold tracking-[-0.02em] text-white/70">Connexion…</p>
    </div>
  );
}
