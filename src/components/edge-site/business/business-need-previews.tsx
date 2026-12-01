"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { BusinessNeedId } from "@/lib/business/business-hub";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-[220px] overflow-hidden rounded-[20px] border border-white/10 bg-[#0B1228] p-3">
      <div className="mb-2 flex items-center gap-1.5" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
      </div>
      {children}
    </div>
  );
}

function NeedVideo({ src, label, active = true }: { src: string; label: string; active?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [showPlay, setShowPlay] = useState(false);

  const play = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    void el
      .play()
      .then(() => setShowPlay(false))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setShowPlay(el.paused);
      });
  }, []);

  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    const sync = () => setShowPlay(el.paused);
    el.addEventListener("playing", sync);
    el.addEventListener("pause", sync);
    el.addEventListener("canplay", play);
    play();
    return () => {
      el.removeEventListener("playing", sync);
      el.removeEventListener("pause", sync);
      el.removeEventListener("canplay", play);
    };
  }, [active, play, src]);

  if (!active) {
    return <div className="h-full min-h-[240px] bg-[#070C1C]" />;
  }

  return (
    <div className="relative h-full min-h-[240px] overflow-hidden bg-[#070C1C]">
      <video
        key={src}
        ref={ref}
        className="absolute inset-0 h-full w-full object-contain"
        src={src}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        aria-label={label}
      />
      {showPlay ? (
        <button
          type="button"
          className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 text-white"
          onClick={play}
          aria-label={`Lire : ${label}`}
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#070C1C] shadow-lg">
            <span className="ml-1 inline-block h-0 w-0 border-y-[10px] border-l-[16px] border-y-transparent border-l-current" />
          </span>
        </button>
      ) : null}
    </div>
  );
}

function ComprendrePreview({ active }: { active?: boolean }) {
  return (
    <NeedVideo
      src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/animation_profil_IDMC.mp4"
      label="Animation profil IDMC — comprendre vos collaborateurs"
      active={active}
    />
  );
}

function CartographierPreview({ active }: { active?: boolean }) {
  return (
    <NeedVideo
      src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/animation_avant_apres_formation.mp4"
      label="Animation avant / après formation — cartographie des compétences"
      active={active}
    />
  );
}

function FormerPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Parcours recommandé</p>
      <p className="mt-2 text-sm font-semibold text-white">IA générative en équipe</p>
      <p className="mt-1 text-[12px] text-white/55">Priorité haute · 4 personnes · intra</p>
      <div className="mt-3 space-y-1.5">
        {["Ciblé par le diagnostic", "Intra ou inter · à distance", "Dossier OPCO préparé avec vous"].map((row) => (
          <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
            {row}
          </div>
        ))}
      </div>
    </Frame>
  );
}

function MarquePreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Académie interne · illustration</p>
      <div className="mt-3 space-y-2">
        {[
          { t: "Académie interne", d: "Votre marque" },
          { t: "Open Badge — IA appliquée", d: "Vérifiable" },
          { t: "Profil LinkedIn · exemple", d: "Preuve" },
        ].map((row) => (
          <div key={row.t} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5">
            <span className="text-[12px] font-medium text-white">{row.t}</span>
            <span className="text-[10px] text-[#E2C07A]">{row.d}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function BusinessNeedPreview({ id, active }: { id: BusinessNeedId; active?: boolean }) {
  if (id === "comprendre") return <ComprendrePreview active={active} />;
  if (id === "cartographier") return <CartographierPreview active={active} />;
  if (id === "former") return <FormerPreview />;
  return <MarquePreview />;
}
