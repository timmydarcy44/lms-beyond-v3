"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { WelcomeTransition } from "@/components/auth/welcome-transition";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  hasShownWelcomeToday,
  hasWelcomeEver,
  markWelcomeShown,
  parisTodayKey,
  safeWelcomeNext,
  WELCOME_EXIT_MS,
  WELCOME_MIN_MS,
  WELCOME_SLOW_MS,
} from "@/lib/auth/welcome-space";

export const dynamic = "force-dynamic";

type WelcomePayload = {
  userId: string;
  firstName: string | null;
  initials: string;
  avatarUrl: string | null;
  returning: boolean;
  destination: string;
  spaceLabel: string;
};

function HelloInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = useMemo(() => safeWelcomeNext(searchParams.get("next")), [searchParams]);
  const [payload, setPayload] = useState<WelcomePayload | null>(null);
  const [progress, setProgress] = useState(8);
  const [holding, setHolding] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(media.matches);
    const onChange = () => setReducedMotion(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();
    const slowTimer = window.setTimeout(() => {
      if (!cancelled) setHolding(true);
    }, WELCOME_SLOW_MS);

    const go = (href: string) => {
      const wait = Math.max(0, WELCOME_MIN_MS - (Date.now() - started));
      window.setTimeout(() => {
        if (cancelled) return;
        setProgress(100);
        setExiting(true);
        window.setTimeout(() => {
          router.replace(href);
          router.refresh();
        }, reducedMotion ? 0 : WELCOME_EXIT_MS);
      }, wait);
    };

    (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase.auth.getUser();
        const userId = data.user?.id;
        if (!userId) {
          throw new Error("empty");
        }
        if (!cancelled) setProgress(32);
        const today = parisTodayKey();
        const response = await fetch(`/api/auth/welcome${requested ? `?next=${encodeURIComponent(requested)}` : ""}`, {
          credentials: "include",
        });
        const json = (await response.json().catch(() => ({}))) as WelcomePayload & { error?: string };
        if (!response.ok || !json.destination) {
          console.error("[auth/hello] redirect failed", json.error || response.status);
          throw new Error("empty");
        }
        if (cancelled) return;
        if (hasShownWelcomeToday(userId, today, window.localStorage)) {
          router.replace(json.destination);
          router.refresh();
          return;
        }
        const returning = json.returning || hasWelcomeEver(userId, window.localStorage);
        markWelcomeShown(userId, today, window.localStorage);
        setPayload({ ...json, returning });
        setProgress(66);
        try {
          router.prefetch(json.destination);
        } catch {
          /* prefetch optional */
        }
        if (!cancelled) setProgress(100);
        go(json.destination);
      } catch {
        if (!cancelled) setError("Nous n’avons pas trouvé votre espace.");
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
    };
  }, [requested, reducedMotion, router]);

  return (
    <WelcomeTransition
      firstName={payload?.firstName ?? null}
      returning={payload?.returning ?? true}
      initials={payload?.initials ?? "B"}
      avatarUrl={payload?.avatarUrl ?? null}
      spaceLabel={payload?.spaceLabel ?? ""}
      progress={progress}
      reducedMotion={reducedMotion}
      holding={holding}
      error={error}
      exiting={exiting}
    />
  );
}

export default function HelloAfterLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#0A0D24]" />
      }
    >
      <HelloInner />
    </Suspense>
  );
}
