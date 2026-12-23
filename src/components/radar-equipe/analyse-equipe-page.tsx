"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Info, Lock, RefreshCw, Sparkle } from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "@/components/entreprise/glass-card";
import {
  ANALYSE_MOTION_STYLE,
  AnimatedBar,
  AnimatedRing,
  introAlreadyPlayed,
  markIntroPlayed,
  motionAllowed,
  Reveal,
  useInViewOnce,
} from "@/components/radar-equipe/analyse-motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { AnalysePagePayload } from "@/lib/radar-equipe/analyse-types";
import { cn } from "@/lib/utils";

function highlightSentence(sentence: string, highlights: string[]) {
  if (!highlights.length) return sentence;
  const escaped = highlights
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return sentence;
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = sentence.split(re);
  return parts.map((part, i) =>
    escaped.some((h) => part.toLowerCase() === h.replace(/\\/g, "").toLowerCase()) ||
    highlights.some((h) => h.toLowerCase() === part.toLowerCase()) ? (
      <span key={`${part}-${i}`} className="underline decoration-white/70 underline-offset-4">
        {part}
      </span>
    ) : (
      <span key={`${part}-${i}`}>{part}</span>
    ),
  );
}

function DiscRadar({
  axes,
  play,
}: {
  axes: NonNullable<AnalysePagePayload["disc"]>["axes"];
  play: boolean;
}) {
  const size = 240;
  const cx = 120;
  const cy = 120;
  const maxR = 88;
  const order = ["d", "i", "s", "c"] as const;
  const angleAt = (i: number) => -Math.PI / 2 + (i * Math.PI) / 2;
  const point = (i: number, pct: number) => {
    const a = angleAt(i);
    const r = (pct / 100) * maxR;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  };
  const poly = order
    .map((key, i) => {
      const axis = axes.find((a) => a.key === key);
      const [x, y] = point(i, axis?.pct ?? 0);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon
          key={f}
          points={order.map((_, i) => point(i, f * 100).join(",")).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,.14)"
        />
      ))}
      {order.map((_, i) => {
        const [x, y] = point(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,.14)" />;
      })}
      <g
        style={{
          transformOrigin: "120px 120px",
          transformBox: "view-box",
          animation: play && motionAllowed() ? "analyse-radar 900ms cubic-bezier(.2,.8,.2,1) 900ms both" : undefined,
        }}
      >
        <polygon points={poly} fill="rgba(123,92,255,.20)" stroke="#7B5CFF" strokeWidth="2.5" />
      </g>
      {order.map((key, i) => {
        const axis = axes.find((a) => a.key === key);
        const [x, y] = point(i, axis?.pct ?? 0);
        return (
          <circle
            key={key}
            cx={x}
            cy={y}
            r="6"
            fill={axis?.color}
            style={{
              animation:
                play && motionAllowed()
                  ? `analyse-fade 300ms cubic-bezier(.2,.8,.2,1) ${1800 + i * 90}ms both`
                  : undefined,
            }}
          />
        );
      })}
    </svg>
  );
}

export function AnalyseEquipePage() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const equipe = search.get("equipe")?.trim() || "all";
  const [data, setData] = useState<AnalysePagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [intro, setIntro] = useState(false);
  const gapsView = useInViewOnce(0.3);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetch(`/api/radar-equipe/analyse?equipe=${encodeURIComponent(equipe)}`);
      const json = (await res.json()) as { analyse?: AnalysePagePayload; error?: string };
      if (!res.ok || !json.analyse) throw new Error(json.error ?? "Chargement impossible");
      setData(json.analyse);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Chargement impossible");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [equipe]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const play = motionAllowed() && !introAlreadyPlayed();
    setIntro(play);
    if (play) {
      const t = window.setTimeout(() => markIntroPlayed(), 2600);
      return () => window.clearTimeout(t);
    }
    markIntroPlayed();
  }, []);

  const setEquipe = (id: string) => {
    const params = new URLSearchParams(search.toString());
    if (id === "all") params.delete("equipe");
    else params.set("equipe", id);
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  const metierFilter = search.get("metier")?.trim() || "";
  const gaps = useMemo(() => {
    if (!data) return [];
    if (!metierFilter) return data.gaps;
    return data.gaps.filter((g) => g.metierId === metierFilter);
  }, [data, metierFilter]);

  const playIntro = intro && !loading;

  return (
    <div className="space-y-6 pb-16">
      <style>{`${ANALYSE_MOTION_STYLE}
@keyframes analyse-radar { from { transform: scale(0); } to { transform: scale(1); } }
@keyframes analyse-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes analyse-gauge { from { width: 0; } }
@keyframes analyse-mark { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: scaleY(1); } }
`}</style>

      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B9A8FF]">Équipe</p>
          <h1 className="mt-2 text-[32px] font-extrabold leading-none tracking-tight text-white min-[760px]:text-[44px]">
            Analyse d’équipe
          </h1>
          <p className="mt-2 text-sm text-[#B8C0E8]">{data?.weekSubtitle ?? "Données agrégées et anonymes"}</p>
        </div>
        <div className="flex flex-col items-stretch gap-2 min-[760px]:flex-row min-[760px]:items-center">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.12] bg-white/[0.08] p-1">
            <FilterPill active={equipe === "all"} onClick={() => setEquipe("all")}>
              Toute l’entreprise
            </FilterPill>
            {(data?.teams ?? []).map((team) => (
              <FilterPill
                key={team.id}
                active={equipe === team.id}
                disabled={!team.enabled}
                title={!team.enabled ? "Moins de 5 diagnostics" : undefined}
                onClick={() => team.enabled && setEquipe(team.id)}
              >
                {team.name}
              </FilterPill>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.08] px-4 text-sm font-semibold text-white"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            Actualiser
          </button>
        </div>
      </header>

      {loading && !data ? (
        <div className="h-40 animate-pulse rounded-[28px] bg-white/10" />
      ) : data?.insufficient ? (
        <Reveal delay={0}>
          <Hero
            sentence={data.insight?.sentence ?? "L’analyse s’affiche à partir de 5 diagnostics"}
            highlights={[]}
            formationsHref={null}
          >
            <div className="mt-5 max-w-md">
              <p className="text-sm text-white/80">
                {data.diagnosticsCount} / 5 diagnostics
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white"
                  style={{ width: `${Math.min(100, (data.diagnosticsCount / 5) * 100)}%` }}
                />
              </div>
              <Link
                href="/dashboard/entreprise/salaries?invite=1"
                className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-extrabold text-[#2E1C9E]"
              >
                Inviter mon équipe au diagnostic
              </Link>
            </div>
          </Hero>
        </Reveal>
      ) : data ? (
        <>
          <Reveal delay={0}>
            <Hero
              sentence={data.insight?.sentence ?? ""}
              highlights={data.insight?.highlights ?? []}
              formationsHref={data.insight?.formationsHref ?? null}
            />
          </Reveal>

          {data.kpis.length ? (
            <div className="grid gap-4 min-[1280px]:grid-cols-4 min-[760px]:grid-cols-2">
              {data.kpis.map((kpi, i) => (
                <Reveal key={kpi.key} delay={70 * (i + 1)}>
                  <GlassCard radius={24} className="flex items-center gap-4 p-4">
                    <AnimatedRing
                      value={kpi.value}
                      color={kpi.color}
                      delay={400 + i * 120}
                      play={playIntro}
                      suffix={kpi.suffix ?? ""}
                      ariaLabel={`${kpi.kicker} ${kpi.value}${kpi.suffix ?? ""}`}
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B9A8FF]">
                        {kpi.kicker}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button type="button" className="text-[#B8C0E8]" aria-label={`Définition : ${kpi.kicker}`}>
                              <Info className="h-3.5 w-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs bg-[#151B3D] text-white">{kpi.tooltip}</TooltipContent>
                        </Tooltip>
                      </p>
                      <p className="mt-1 text-[17px] font-extrabold text-white">{kpi.label}</p>
                      <p className="mt-1 text-sm text-[#B8C0E8]">{kpi.help}</p>
                    </div>
                  </GlassCard>
                </Reveal>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-4 min-[1280px]:flex-row">
            {data.disc ? (
              <Reveal delay={280} className="min-[1280px]:flex-[1.3]">
                <GlassCard className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[17px] font-extrabold text-white">Dynamique d’équipe</h2>
                    <p className="text-xs text-[#B8C0E8]">Profils DISC agrégés</p>
                  </div>
                  <div className="mt-4 flex flex-col items-center gap-6 min-[900px]:flex-row">
                    <DiscRadar axes={data.disc.axes} play={playIntro} />
                    <div className="w-full flex-1 space-y-3">
                      {data.disc.axes.map((axis, i) => (
                        <div key={axis.key}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 font-semibold text-white">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ background: axis.color }} />
                              {axis.label}
                            </span>
                            <span className="text-[#B8C0E8]">{axis.pct} %</span>
                          </div>
                          <AnimatedBar pct={axis.pct} color={axis.color} play={playIntro} delay={1000 + i * 110} />
                        </div>
                      ))}
                      {data.disc.missingAdvice ? (
                        <p className="rounded-2xl px-3 py-2 text-sm text-[#D9D0FF]" style={{ background: "rgba(123,92,255,.18)" }}>
                          {data.disc.missingAdvice}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </GlassCard>
              </Reveal>
            ) : null}

            <Reveal delay={350} className="min-[1280px]:flex-1">
              <GlassCard className="flex h-full flex-col p-5">
                <h2 className="text-[17px] font-extrabold text-white">Signaux faibles</h2>
                <div className="mt-4 space-y-3">
                  {data.signals.map((signal) => (
                    <div
                      key={signal.id}
                      className="flex gap-3 rounded-[18px] p-3"
                      style={
                        signal.tone === "attention"
                          ? { background: "rgba(255,181,71,.12)", border: "1px solid rgba(255,181,71,.35)" }
                          : signal.tone === "ok"
                            ? { background: "rgba(34,195,142,.12)", border: "1px solid rgba(34,195,142,.28)" }
                            : { background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }
                      }
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold"
                        style={
                          signal.tone === "attention"
                            ? { background: "#FFB547", color: "#3A2200" }
                            : signal.tone === "ok"
                              ? { background: "#22C38E", color: "#06281C" }
                              : { background: "rgba(255,255,255,.10)", color: "#fff" }
                        }
                      >
                        {signal.tone === "attention" ? "!" : signal.tone === "ok" ? "✓" : "i"}
                      </span>
                      <div>
                        <p
                          className="text-sm font-extrabold"
                          style={{ color: signal.tone === "attention" ? "#FFD08A" : "#fff" }}
                        >
                          {signal.title}
                        </p>
                        <p
                          className="mt-1 text-sm"
                          style={{ color: signal.tone === "attention" ? "#F5DDB8" : "#B8C0E8" }}
                        >
                          {signal.body}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link href="/dashboard/entreprise/besoins-competences" className="mt-auto pt-4 text-sm font-semibold text-[#C9BCFF]">
                  Voir les recommandations →
                </Link>
              </GlassCard>
            </Reveal>
          </div>

          <div ref={gapsView.ref}>
            {gaps.length === 0 ? null : (
              <GlassCard className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[17px] font-extrabold text-white">Écarts de compétences collectifs</h2>
                  {data.metiers.length ? (
                    <label className="text-sm text-[#B8C0E8]">
                      <span className="sr-only">Filtrer par métier</span>
                      <select
                        className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm text-white"
                        value={metierFilter}
                        onChange={(e) => {
                          const params = new URLSearchParams(search.toString());
                          if (!e.target.value) params.delete("metier");
                          else params.set("metier", e.target.value);
                          const q = params.toString();
                          router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
                        }}
                      >
                        <option value="">Par métier</option>
                        {data.metiers.map((m) => (
                          <option key={m.id} value={m.id} className="text-slate-900">
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              <div className="grid gap-4 min-[760px]:grid-cols-2">
                {gaps.map((gap, i) => {
                  const meanPct = Math.max(0, Math.min(100, (gap.meanLevel / 15) * 100));
                  const targetPct = Math.max(0, Math.min(100, (gap.target / 15) * 100));
                  const animate = gapsView.visible;
                  return (
                    <GlassCard key={`${gap.metierId}-${gap.skill}`} inset className="p-5" radius={24}>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-[17px] font-extrabold text-white">{gap.skill}</h3>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
                          style={{ background: "rgba(255,122,89,.18)", color: "#FFB3A0" }}
                        >
                          {gap.underTargetPill}
                        </span>
                      </div>
                      <div className="relative mt-5 h-[22px]">
                        <div className="absolute top-1/2 h-3 w-full -translate-y-1/2 rounded-full bg-white/10" />
                        <div
                          className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full"
                          style={{
                            width: animate || !motionAllowed() ? `${meanPct}%` : 0,
                            background: `linear-gradient(90deg, ${gap.color}, ${gap.color}cc)`,
                            transition: "width 900ms cubic-bezier(.2,.8,.2,1)",
                            transitionDelay: `${i * 110}ms`,
                          }}
                        />
                        <div
                          className="absolute top-0 h-[22px] w-[3px] rounded-full bg-white"
                          style={{
                            left: `calc(${targetPct}% - 1px)`,
                            animation:
                              animate && motionAllowed()
                                ? `analyse-mark 400ms cubic-bezier(.2,.8,.2,1) ${900 + i * 110}ms both`
                                : undefined,
                            transformOrigin: "center",
                          }}
                        />
                      </div>
                      <div className="mt-2 flex justify-between text-xs text-[#B8C0E8]">
                        <span>Niveau moyen {gap.meanLevel}/15</span>
                        <span>Cible {gap.target}/15</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="text-sm text-[#B8C0E8]">{gap.profilesLabel}</p>
                        <Link
                          href={gap.moduleHref}
                          className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-extrabold text-[#2E1C9E]"
                        >
                          Voir le module →
                        </Link>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
              {data.moreGaps ? (
                <Link href="/dashboard/entreprise/besoins-competences" className="mt-4 inline-block text-sm font-semibold text-[#C9BCFF]">
                  Voir tous les écarts →
                </Link>
              ) : null}
              </GlassCard>
            )}
          </div>

          {data.actions.length ? (
            <section>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B9A8FF]">Actions recommandées</p>
              <div className="mt-3 grid gap-4 min-[900px]:grid-cols-3">
                {data.actions.map((action, i) => (
                  <Reveal key={action.n} delay={70 * (i + 8)}>
                    <GlassCard radius={24} className="flex h-full flex-col p-5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-white"
                        style={{ background: "rgba(123,92,255,.20)" }}
                      >
                        {action.n}
                      </span>
                      <h3 className="mt-3 text-[17px] font-extrabold text-white">{action.title}</h3>
                      <p className="mt-2 flex-1 text-sm text-[#B8C0E8]">{action.body}</p>
                      <Link href={action.href} className="mt-4 text-sm font-semibold text-white">
                        {action.linkLabel} →
                      </Link>
                    </GlassCard>
                  </Reveal>
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : null}

      <div className="flex flex-wrap items-start gap-2 rounded-[20px] border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-[#B8C0E8]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          Données agrégées et anonymisées. Aucune information individuelle n’est accessible ici. Affichage à partir de 5
          diagnostics.{" "}
          <Link href="/legal/privacy" className="font-semibold text-[#C9BCFF]">
            En savoir plus
          </Link>
        </p>
      </div>
    </div>
  );
}

function FilterPill({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold",
        active ? "bg-white text-[#101A55]" : "text-[#C9CEEA]",
        disabled && "cursor-not-allowed opacity-45",
      )}
    >
      {children}
    </button>
  );
}

function Hero({
  sentence,
  highlights,
  formationsHref,
  children,
}: {
  sentence: string;
  highlights: string[];
  formationsHref: string | null;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-[28px] p-6 min-[760px]:p-8"
      style={{
        background: "linear-gradient(135deg, #7B5CFF 0%, #4B2FD6 48%, #2E1C9E 100%)",
      }}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full"
        style={{ background: "radial-gradient(circle, #A08BFF 0%, transparent 70%)" }}
        aria-hidden
      />
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">L’essentiel de la semaine</p>
      <div className="mt-4 flex flex-col gap-4 min-[900px]:flex-row min-[900px]:items-start min-[900px]:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <Sparkle className="h-5 w-5 text-white" />
          </span>
          <p className="text-[22px] font-extrabold leading-snug text-white min-[760px]:text-[24px]">
            {highlightSentence(sentence, highlights)}
          </p>
        </div>
        {formationsHref ? (
          <Link
            href={formationsHref}
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-white px-5 text-sm font-extrabold text-[#2E1C9E]"
          >
            Voir les formations →
          </Link>
        ) : null}
      </div>
      {children}
    </div>
  );
}
