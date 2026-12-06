"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PULSE_FIXED_QUESTIONS } from "@/lib/pulse/questions";

type Me = {
  cardVisible?: boolean;
};

export function SalarieHomePulseCard() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    void fetch("/api/pulse/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: Me | null) => setMe(json ?? {}))
      .catch(() => setMe({}));
  }, []);

  if (!me?.cardVisible) return null;
  const faces = PULSE_FIXED_QUESTIONS[0].faces;

  return (
    <section className="mb-5 overflow-hidden rounded-[28px] bg-[#12183A] px-5 py-6 sm:px-7">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9AA3C7]">Pulse · votre semaine</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Comment allez-vous cette semaine ?</h2>
          <p className="mt-1 max-w-xl text-sm text-[#B7BED8]">
            30 secondes. Vos réponses restent les vôtres : votre entreprise ne voit qu’une moyenne anonyme.
          </p>
          <p className="mt-2 text-xs font-semibold text-[#8EE0B5]">🔒 Visible par vous seul</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {faces.map((face) => (
            <button
              key={face.value}
              type="button"
              onClick={() => router.push(`/dashboard/salarie/pulse?mood=${face.value}`)}
              className="flex w-[64px] flex-col items-center gap-1 rounded-2xl bg-white/5 py-2 text-white hover:bg-white/10"
            >
              <span className="text-2xl">{face.emoji}</span>
              <span className="text-[10px] text-[#9AA3C7]">{face.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
