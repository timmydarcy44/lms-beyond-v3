"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(.2,.8,.2,1)";
const INTRO_KEY = "byound.analyse-equipe.intro";

export function motionAllowed() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.getAttribute("data-neuro") === "on") return false;
  return true;
}

export function introAlreadyPlayed() {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) === "1";
  } catch {
    return true;
  }
}

export function markIntroPlayed() {
  try {
    window.sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    /* ignore quota / private mode */
  }
}

export function Reveal({
  children,
  delay = 0,
  className,
  inView = true,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  inView?: boolean;
}) {
  const play = motionAllowed() && !introAlreadyPlayed() && inView;
  return (
    <div
      className={cn(className)}
      style={
        play
          ? {
              animation: `analyse-reveal 500ms ${EASE} ${delay}ms both`,
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

export function useInViewOnce(threshold = 0.3) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motionAllowed()) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, visible };
}

export function useCountUp(value: number, { duration = 1100, play = true }: { duration?: number; play?: boolean }) {
  const [shown, setShown] = useState(play ? 0 : value);
  const fromRef = useRef(play ? 0 : value);
  useEffect(() => {
    if (!play || !motionAllowed()) {
      setShown(value);
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, play]);
  return shown;
}

export function AnimatedRing({
  value,
  color,
  delay = 0,
  play = true,
  suffix = "",
  ariaLabel,
}: {
  value: number;
  color: string;
  delay?: number;
  play?: boolean;
  suffix?: string;
  ariaLabel: string;
}) {
  const r = 50;
  const c = 2 * Math.PI * r;
  const shown = useCountUp(value, { duration: 1100, play });
  const [dash, setDash] = useState(play && motionAllowed() ? 0 : (value / 100) * c);
  useEffect(() => {
    if (!play || !motionAllowed()) {
      setDash((value / 100) * c);
      return;
    }
    const from = 0;
    const to = (value / 100) * c;
    const startAt = performance.now() + delay;
    let raf = 0;
    const tick = (now: number) => {
      if (now < startAt) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startAt) / 1100);
      const eased = 1 - Math.pow(1 - t, 3);
      setDash(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, c, delay, play]);

  return (
    <div className="relative h-[110px] w-[110px] shrink-0" aria-label={ariaLabel}>
      <span className="sr-only">{Math.round(value)}{suffix}</span>
      <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden>
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="10" />
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          transform="rotate(-90 55 55)"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[28px] font-extrabold text-white">
        {shown}
        {suffix ? <span className="text-[14px] font-bold">{suffix}</span> : null}
      </span>
    </div>
  );
}

export function AnimatedBar({
  pct,
  color,
  play = true,
  delay = 0,
}: {
  pct: number;
  color: string;
  play?: boolean;
  delay?: number;
}) {
  const [width, setWidth] = useState(play && motionAllowed() ? 0 : pct);
  useEffect(() => {
    if (!play || !motionAllowed()) {
      setWidth(pct);
      return;
    }
    const startAt = performance.now() + delay;
    let raf = 0;
    const tick = (now: number) => {
      if (now < startAt) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startAt) / 900);
      const eased = 1 - Math.pow(1 - t, 3);
      setWidth(pct * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pct, delay, play]);

  return (
    <div className="h-[10px] w-full overflow-visible rounded-full bg-white/[0.08]">
      <div
        className="h-[10px] rounded-full"
        style={{
          width: `${width}%`,
          background: color,
          boxShadow: `0 0 12px ${color}8C`,
          transition: play ? undefined : "width 300ms cubic-bezier(.2,.8,.2,1)",
        }}
      />
    </div>
  );
}

export function analyseRevealKeyframes(): CSSProperties {
  return {};
}

export const ANALYSE_MOTION_STYLE = `
@keyframes analyse-reveal {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .analyse-reveal-skip { animation: none !important; }
}
`;
