"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { WelcomeTransition } from "@/components/auth/welcome-transition";
import { browserAuthHeaders } from "@/lib/auth/browser-auth-headers";
import {
  hasShownWelcomeToday,
  hasWelcomeEver,
  markWelcomeShown,
  parisTodayKey,
  safeInternalPath,
  safeWelcomeNext,
  WELCOME_EXIT_MS,
  WELCOME_MIN_MS,
  WELCOME_PREVIEW_INOLYA,
  WELCOME_SLOW_MS,
} from "@/lib/auth/welcome-space";
import { markPageEnterSkip } from "@/lib/ui/page-enter";

export const dynamic = "force-dynamic";

type WelcomePayload = {
  userId: string;
  firstName: string | null;
  initials: string;
  avatarUrl: string | null;
  orgLogoUrl: string | null;
  returning: boolean;
  destination: string;
  spaceLabel: string;
};

async function resolveFallbackDestination(): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/resolve-destination", {
      method: "POST",
      credentials: "include",
      headers: await browserAuthHeaders({ "Content-Type": "application/json" }),
      body: "{}",
    });
    const json = (await response.json().catch(() => ({}))) as { destination?: string };
    return safeInternalPath(json.destination ?? null);
  } catch {
    return null;
  }
}

function HelloInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = useMemo(() => safeWelcomeNext(searchParams.get("next")), [searchParams]);
  const previewInolya = searchParams.get("preview") === WELCOME_PREVIEW_INOLYA.key;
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
    if (previewInolya) {
      setPayload({
        userId: "preview-inolya",
        firstName: WELCOME_PREVIEW_INOLYA.firstName,
        initials: WELCOME_PREVIEW_INOLYA.initials,
        avatarUrl: null,
        orgLogoUrl: WELCOME_PREVIEW_INOLYA.orgLogoUrl,
        returning: true,
        destination: "/dashboard/entreprise",
        spaceLabel: WELCOME_PREVIEW_INOLYA.spaceLabel,
      });
      setProgress(100);
      return;
    }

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
          markPageEnterSkip();
          router.replace(href);
          router.refresh();
        }, reducedMotion ? 0 : WELCOME_EXIT_MS);
      }, wait);
    };

    (async () => {
      try {
        if (!cancelled) setProgress(32);
        const today = parisTodayKey();
        const authHeaders = await browserAuthHeaders();
        const response = await fetch(`/api/auth/welcome${requested ? `?next=${encodeURIComponent(requested)}` : ""}`, {
          credentials: "include",
          headers: authHeaders,
        });
        const json = (await response.json().catch(() => ({}))) as Partial<WelcomePayload> & { error?: string };
        let dest = response.ok ? safeInternalPath(json.destination) : null;
        if (!dest) {
          console.error("[auth/hello] welcome failed", json.error || response.status);
          dest = await resolveFallbackDestination();
        }
        dest = dest ?? requested ?? "/dashboard";
        if (cancelled) return;

        const userId = json.userId || "session";
        if (json.userId && hasShownWelcomeToday(json.userId, today, window.localStorage)) {
          router.replace(dest);
          router.refresh();
          return;
        }
        if (json.userId) {
          const returning = json.returning || hasWelcomeEver(userId, window.localStorage);
          markWelcomeShown(json.userId, today, window.localStorage);
          setPayload({
            userId: json.userId,
            firstName: json.firstName ?? null,
            initials: json.initials ?? "B",
            avatarUrl: json.avatarUrl ?? null,
            orgLogoUrl: json.orgLogoUrl ?? null,
            returning,
            destination: dest,
            spaceLabel: json.spaceLabel ?? "",
          });
        }
        setProgress(66);
        try {
          router.prefetch(dest);
        } catch {
          /* prefetch optional */
        }
        if (!cancelled) setProgress(100);
        go(dest);
      } catch {
        if (!cancelled) go(requested ?? "/dashboard");
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
    };
  }, [previewInolya, requested, reducedMotion, router]);

  return (
    <WelcomeTransition
      firstName={payload?.firstName ?? null}
      returning={payload?.returning ?? true}
      initials={payload?.initials ?? "B"}
      avatarUrl={payload?.avatarUrl ?? null}
      orgLogoUrl={payload?.orgLogoUrl ?? null}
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
    <Suspense fallback={<div className="min-h-dvh bg-[#0A0D24]" />}>
      <HelloInner />
    </Suspense>
  );
}
