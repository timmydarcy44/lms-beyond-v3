"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildAlerts, climateSentence, moodCaption, trendDelta, trendWord } from "@/lib/pulse/insights";
import { EntrepriseCseBanner } from "@/components/pulse/entreprise-pulse-home-card";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";

type Means = { mood?: number; energy?: number; workload?: number; support?: number; recognition?: number };
type Team = { key: string; label: string; n: number; suppressed?: boolean; means?: Means };
type Week = { week: string; n: number; suppressed?: boolean; means?: Means | null };

type Payload = {
  cseConfirmed?: boolean;
  enabled?: boolean;
  closedWeek?: string;
  aggregates?: {
    participants?: number;
    headcount?: number;
    global?: { n?: number; suppressed?: boolean; means?: Means };
    teams?: Team[];
    weeks?: Week[];
  };
};

const DIMS: Array<{ key: keyof Means; label: string }> = [
  { key: "energy", label: "Énergie" },
  { key: "workload", label: "Charge de travail" },
  { key: "support", label: "Ambiance d’équipe" },
  { key: "recognition", label: "Reconnaissance" },
];

export function EntreprisePulsePage() {
  const [data, setData] = useState<Payload | null>(null);
  useEffect(() => {
    void fetch("/api/pulse/aggregates", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const agg = data?.aggregates;
  const suppressed = Boolean(agg?.global?.suppressed);
  const weeks = agg?.weeks ?? [];
  const latest = agg?.global?.means ?? {};
  const previous = weeks[1]?.means ?? null;
  const alerts = useMemo(() => buildAlerts({ series: weeks.map((w) => w.means ?? {}), latest }), [weeks, latest]);
  const mood = latest.mood ?? null;
  const moodDelta = trendDelta(mood, previous?.mood ?? null);

  return (
    <div className="min-h-screen bg-transparent text-[#07080B]">
      <EnterpriseSidebar />
      <main className="px-4 py-8 sm:px-6 lg:px-8">
        <EntrepriseCseBanner />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C9C2FF]">Équipe · Pulse</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white">Le climat de vos équipes</h1>
        <p className="mt-2 text-sm text-[#C3CBF0]">Moyennes anonymes des check-ins hebdomadaires. Aucune réponse individuelle n’est visible.</p>

        {suppressed || !agg ? (
          <section className="mt-8 rounded-[28px] bg-white p-8">
            <p className="text-lg font-extrabold">Pas encore assez de réponses pour afficher un résultat anonyme.</p>
            <p className="mt-2 text-sm text-[#5B6380]">Les résultats n’apparaissent que pour les semaines closes, à partir de 5 réponses.</p>
          </section>
        ) : (
          <>
            <section className="mt-8 grid gap-4 rounded-[28px] bg-[#0B1B3A] p-6 text-white lg:grid-cols-[220px_minmax(0,1fr)_220px]">
              <Gauge value={mood ?? 0} />
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9BB0D6]">Température globale · cette semaine</p>
                <h2 className="mt-2 text-3xl font-extrabold">{climateSentence({ mood, workloadDelta: trendDelta(latest.workload ?? null, previous?.workload ?? null), supportDelta: trendDelta(latest.support ?? null, previous?.support ?? null) }).replace("Le climat est ", "Le climat est ")}</h2>
                <p className="mt-2 text-sm text-white/70">
                  {mood != null ? `${moodCaption(mood)} · ${mood}/5` : null}
                </p>
              </div>
              <div>
                <p className="text-sm text-white/60">Participation</p>
                <p className="text-2xl font-extrabold">
                  {agg.participants ?? 0} / {agg.headcount ?? 0} salariés
                </p>
                <p className="mt-2 text-sm text-white/50">Tendance : {moodDelta != null ? `${moodDelta > 0 ? "+" : ""}${moodDelta}` : "stable"} vs semaine passée</p>
              </div>
            </section>

            <section className="mt-6">
              <h3 className="mb-3 text-sm font-bold text-[#C3CBF0]">Les 4 dimensions</h3>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {DIMS.map((dim) => {
                  const value = latest[dim.key] ?? null;
                  const delta = trendDelta(value, previous?.[dim.key] ?? null);
                  return (
                    <article key={dim.key} className="rounded-[24px] bg-white p-4">
                      <p className="text-sm text-[#5B6380]">{dim.label}</p>
                      <p className="mt-1 text-3xl font-extrabold">
                        {value ?? "—"}
                        <span className="ml-2 text-sm font-semibold text-[#5B6380]">{trendWord(delta)}</span>
                      </p>
                      <Sparkline weeks={weeks} dim={dim.key} />
                    </article>
                  );
                })}
              </div>
            </section>

            <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
              <section className="rounded-[24px] bg-white p-5">
                <h3 className="font-extrabold">Par équipe</h3>
                <ul className="mt-4 space-y-3">
                  {(agg.teams ?? []).map((team) => (
                    <li key={team.key} className="border-b border-[#EEE] pb-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold">{team.label}</p>
                          <p className="text-xs text-[#5B6380]">{team.n} personne{team.n > 1 ? "s" : ""}</p>
                        </div>
                        {team.suppressed ? (
                          <p className="max-w-[260px] text-right text-xs text-[#5B6380]">🔒 Groupe trop petit pour garantir l’anonymat (minimum 5 réponses)</p>
                        ) : (
                          <p className="text-lg font-extrabold">{team.means?.mood ?? "—"}</p>
                        )}
                      </div>
                      {!team.suppressed ? (
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEE]">
                          <div className="h-full rounded-full bg-[#3DDC97]" style={{ width: `${((team.means?.mood ?? 0) / 5) * 100}%` }} />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-[24px] bg-white p-5">
                <h3 className="font-extrabold">Pistes d’action</h3>
                <ul className="mt-4 space-y-3">
                  {alerts.length === 0 ? <li className="text-sm text-[#5B6380]">Aucune alerte cette semaine.</li> : null}
                  {alerts.map((alert) => (
                    <li key={`${alert.kind}-${alert.dimension}`} className="rounded-2xl bg-[#F4F4F1] p-3">
                      <p className="font-bold">{alert.title}</p>
                      <p className="mt-1 text-sm text-[#3A3D45]">{alert.body}</p>
                      <Link
                        href={`/dashboard/entreprise/formations/catalogue?q=${encodeURIComponent(alert.catalogQuery)}`}
                        className="mt-2 inline-flex text-sm font-semibold text-[#6E5BFF]"
                      >
                        Formation du catalogue Byound →
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}

        <p className="mt-8 text-xs text-[#5B6380]">
          🔒 Résultats calculés uniquement sur des groupes d’au moins 5 réponses. Aucune réponse, note ou identité individuelle n’est accessible, y compris pour les administrateurs.
        </p>
      </main>
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const clamped = Math.min(5, Math.max(0, value));
  const pct = clamped / 5;
  return (
    <div className="flex flex-col items-center justify-center">
      <div
        className="h-24 w-44"
        style={{
          background: `conic-gradient(from 180deg, #E24B4A 0deg, #E8A54B 90deg, #3DDC97 180deg, transparent 180deg)`,
          borderRadius: "200px 200px 0 0",
          maskImage: "radial-gradient(circle at 50% 100%, transparent 52px, black 53px)",
        }}
      />
      <p className="-mt-6 text-3xl font-extrabold">{clamped.toFixed(1)}<span className="text-base text-white/50">/5</span></p>
      <p className="text-xs text-white/50">{moodCaption(clamped)}</p>
      <span className="sr-only">{pct}</span>
    </div>
  );
}

function Sparkline({ weeks, dim }: { weeks: Week[]; dim: keyof Means }) {
  const values = [...weeks].reverse().map((w) => w.means?.[dim] ?? null);
  return (
    <svg viewBox="0 0 120 28" className="mt-3 h-8 w-full">
      {values.map((v, i) => {
        if (v == null) return null;
        const x = (i / Math.max(values.length - 1, 1)) * 110 + 5;
        const y = 24 - (v / 5) * 20;
        return <circle key={i} cx={x} cy={y} r="2.2" fill={v < 2.5 ? "#E24B4A" : "#3DDC97"} />;
      })}
    </svg>
  );
}
