"use client";

import Link from "next/link";
import { WelcomeWhiteLogo } from "@/components/auth/welcome-white-logo";
import { welcomeHeadline, WELCOME_EXIT_MS } from "@/lib/auth/welcome-space";

export function WelcomeTransition({
  firstName,
  returning,
  initials,
  avatarUrl,
  orgLogoUrl,
  spaceLabel,
  progress,
  reducedMotion,
  holding,
  error,
  exiting,
}: {
  firstName: string | null;
  returning: boolean;
  initials: string;
  avatarUrl: string | null;
  orgLogoUrl?: string | null;
  spaceLabel: string;
  progress: number;
  reducedMotion: boolean;
  holding: boolean;
  error: string | null;
  exiting: boolean;
}) {
  const title = welcomeHeadline(returning, firstName);
  const subtitle = holding ? "Encore un instant…" : spaceLabel;
  const p = Math.max(0, Math.min(100, progress));
  const animate = !reducedMotion;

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
        @keyframes welcome-avatar {
          from { opacity: 0; transform: scale(0.92); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes welcome-up {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div className="relative z-[1] flex flex-col items-center" style={{ gap: 18 }}>
        {orgLogoUrl ? (
          <div
            className="relative flex flex-col items-center"
            style={{ animation: animate ? "welcome-avatar 400ms ease forwards" : undefined }}
          >
            <WelcomeWhiteLogo src={orgLogoUrl} />
            <div className="mt-8 h-[2px] w-[120px] overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div
                className="h-full rounded-full bg-white"
                style={{ width: `${p}%`, transition: "width 280ms ease" }}
              />
            </div>
          </div>
        ) : (
          <div
            className="relative grid place-items-center"
            style={{
              width: 156,
              height: 156,
              animation: animate ? "welcome-avatar 400ms ease forwards" : undefined,
            }}
          >
            {reducedMotion ? (
              <span className="absolute bottom-1 h-2 w-2 rounded-full bg-[#C9C2FF]" aria-hidden />
            ) : (
              <span
                aria-hidden
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(#C9C2FF 0deg, #6E5BFF ${p * 3.6}deg, #FFFFFF14 ${p * 3.6}deg 360deg)`,
                }}
              />
            )}
            <div className="relative grid h-[144px] w-[144px] place-items-center rounded-full bg-[#0A0D24]">
              <div className="grid h-[132px] w-[132px] place-items-center overflow-hidden rounded-full bg-gradient-to-b from-[#8B7BFF] to-[#5B48E8] text-[38px] font-extrabold text-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
            </div>
          </div>
        )}

        <p
          className="text-[14px] font-extrabold uppercase text-[#C9C2FF]"
          style={{
            letterSpacing: 2,
            animation: animate ? "welcome-up 400ms ease 80ms both" : undefined,
          }}
        >
          Connexion réussie
        </p>
        <h1
          role="status"
          aria-live="polite"
          className="text-center text-[64px] font-extrabold leading-[1.05] text-white"
          style={{
            letterSpacing: -2.4,
            animation: animate ? "welcome-up 400ms ease 160ms both" : undefined,
          }}
        >
          {title}
        </h1>
        <p
          role="status"
          aria-live="polite"
          className="text-center text-[18px] text-[#AEB4D6]"
          style={{ animation: animate ? "welcome-up 400ms ease 240ms both" : undefined }}
        >
          {subtitle}
        </p>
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
