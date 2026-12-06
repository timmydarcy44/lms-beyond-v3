"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { climateSentence, moodCaption } from "@/lib/pulse/insights";
import { enterprisePulseCardVisible } from "@/lib/pulse/visibility";

type Payload = {
  enabled?: boolean;
  cseConfirmed?: boolean;
  cardSeen?: boolean;
  preview?: {
    global?: { suppressed?: boolean; means?: { mood?: number } };
    participants?: number;
    headcount?: number;
  };
};

export function EntreprisePulseHomeCard() {
  const [data, setData] = useState<Payload | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    void fetch("/api/pulse/settings", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const suppressed = Boolean(data?.preview?.global?.suppressed);
  const visible = enterprisePulseCardVisible({
    enabled: Boolean(data?.enabled),
    cseConfirmed: Boolean(data?.cseConfirmed),
    seenThisWeek: Boolean(data?.cardSeen) || hidden,
    previousWeekSuppressed: suppressed,
  });
  if (!visible) return null;
  const mood = data?.preview?.global?.means?.mood ?? null;

  async function dismiss() {
    setHidden(true);
    await fetch("/api/pulse/card-seen", { method: "POST", credentials: "include" });
  }

  return (
    <section className="mb-6 overflow-hidden rounded-[28px] bg-[#0B1B3A] p-5 text-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9BB0D6]">Le climat de vos équipes cette semaine</p>
          <p className="mt-2 text-2xl font-extrabold">{mood != null ? `${mood}/5 · ${moodCaption(mood)}` : "Température globale"}</p>
          <p className="mt-1 max-w-2xl text-sm text-white/70">
            {climateSentence({ mood, workloadDelta: null, supportDelta: null })}
          </p>
          <p className="mt-2 text-xs text-white/50">
            Participation {data?.preview?.participants ?? 0}/{data?.preview?.headcount ?? 0} · semaine précédente close
          </p>
        </div>
        <button type="button" onClick={() => void dismiss()} className="text-white/50" aria-label="Fermer">
          ×
        </button>
      </div>
      <Link
        href="/dashboard/entreprise/pulse"
        onClick={() => void dismiss()}
        className="mt-4 inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-bold text-[#07080B]"
      >
        Voir le détail
      </Link>
    </section>
  );
}

export function EntrepriseCseBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    void fetch("/api/pulse/settings", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { enabled?: boolean; cseConfirmed?: boolean } | null) => {
        setShow(Boolean(json?.enabled && !json?.cseConfirmed));
      })
      .catch(() => undefined);
  }, []);
  if (!show) return null;
  return (
    <section className="mb-6 rounded-[24px] border border-[#E7C56A] bg-[#FFF7DF] p-5">
      <p className="font-extrabold text-[#07080B]">Byound a activé Pulse pour votre organisation.</p>
      <p className="mt-1 text-sm text-[#3A3D45]">
        Confirmez que votre CSE a été informé et consulté (si vous en avez un) pour lancer le premier envoi.
      </p>
      <button
        type="button"
        className="mt-3 h-10 rounded-full bg-[#07080B] px-4 text-sm font-bold text-white"
        onClick={() => {
          void fetch("/api/pulse/cse-confirm", { method: "POST", credentials: "include" }).then(() => setShow(false));
        }}
      >
        Je confirme
      </button>
    </section>
  );
}
