"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { WelcomeConnectBar } from "@/components/auth/welcome-connect-mark";
import { WelcomeWhiteLogo } from "@/components/auth/welcome-white-logo";
import { welcomeHeadline, welcomeMomentMessage, WELCOME_EXIT_MS } from "@/lib/auth/welcome-space";

const LOGO_FADE_MS = 1100;
const BAR_FADE_MS = 900;
const GREETING_FADE_MS = 1600;
const MOMENT_FADE_MS = 1800;

export function WelcomeTransition({
  firstName,
  returning,
  orgLogoUrl,
  spaceLabel: _spaceLabel,
  progress,
  reducedMotion,
  holding,
  error,
  exiting,
}: {
  firstName: string | null;
  returning: boolean;
  orgLogoUrl?: string | null;
  spaceLabel: string;
  progress: number;
  reducedMotion: boolean;
  holding: boolean;
  error: string | null;
  exiting: boolean;
}) {
  const title = welcomeHeadline(returning, firstName);
  const moment = welcomeMomentMessage();
  const p = Math.max(0, Math.min(100, progress));
  const animate = !reducedMotion;
  const [barDone, setBarDone] = useState(reducedMotion);
  const [greetingOn, setGreetingOn] = useState(reducedMotion);
  const onBarComplete = useCallback(() => setBarDone(true), []);
  const readyForGreeting = barDone && (reducedMotion || p >= 66);

  useEffect(() => {
    if (!readyForGreeting) return;
    if (!animate) {
      setGreetingOn(true);
      return;
    }
    const t = window.setTimeout(() => setGreetingOn(true), 240);
    return () => window.clearTimeout(t);
  }, [readyForGreeting, animate]);

  if (error) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center bg-[#0A0D24] px-6 text-center">
        <Halos />
        <p className="relative z-[1] text-[18px] text-[#AEB4D6]">{error}</p>
        <Link
          href="/login"
          className="relative z-[1] mt-[18px] rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-white"
        >
          Revenir à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-dvh flex-col items-center justify-center bg-[#0A0D24] px-6"
      style={{
        opacity: exiting && animate ? 0 : 1,
        transition: animate ? `opacity ${WELCOME_EXIT_MS}ms ease` : undefined,
      }}
    >
      <Halos />
      <style>{`
        @keyframes welcome-logo-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
      <div className="relative z-[1] flex flex-col items-center" style={{ gap: 28 }}>
        <div
          className="relative flex flex-col items-center"
          style={{
            minHeight: 72,
            opacity: animate ? 0 : 1,
            animation: animate ? `welcome-logo-in ${LOGO_FADE_MS}ms ease forwards` : undefined,
          }}
        >
          {orgLogoUrl?.trim() ? <WelcomeWhiteLogo src={orgLogoUrl.trim()} /> : <div className="h-[72px] w-[200px]" aria-hidden />}
        </div>

        <div className="relative flex w-full items-center justify-center" style={{ minHeight: 128 }}>
          <div
            className="absolute inset-x-0 top-[28px] flex justify-center"
            style={{
              opacity: readyForGreeting ? 0 : 1,
              transition: animate ? `opacity ${BAR_FADE_MS}ms ease` : undefined,
              pointerEvents: "none",
            }}
          >
            <WelcomeConnectBar reducedMotion={reducedMotion} onComplete={onBarComplete} />
          </div>
          <div className="flex flex-col items-center" style={{ gap: 14 }}>
            <h1
              role="status"
              aria-live="polite"
              className="text-center text-[64px] font-extrabold leading-[1.05] text-white"
              style={{
                letterSpacing: -2.4,
                opacity: greetingOn ? 1 : 0,
                transition: animate ? `opacity ${GREETING_FADE_MS}ms ease` : undefined,
              }}
            >
              {title}
            </h1>
            <p
              role="status"
              aria-live="polite"
              className="text-center text-[18px] text-[#AEB4D6]"
              style={{
                opacity: greetingOn ? 1 : 0,
                transition: animate
                  ? `opacity ${MOMENT_FADE_MS}ms ease ${greetingOn ? 280 : 0}ms`
                  : undefined,
              }}
            >
              {holding ? "Encore un instant…" : moment}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Halos() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 30%, rgba(110,91,255,0.33), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 100% 100%, rgba(47,123,246,0.2), transparent 65%)",
        }}
      />
    </>
  );
}
