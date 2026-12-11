"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SectorPlay } from "@/lib/training-courses/sector-plays";
import type { SurmesurePreconPayload } from "@/lib/training-courses/surmesure-preconisations";

function PlayCard({
  play,
  tone,
  onPick,
}: {
  play: SectorPlay;
  tone: "sector" | "team";
  onPick: (play: SectorPlay) => void;
}) {
  return (
    <article className="flex flex-col rounded-[22px] border border-violet-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500">
        {tone === "team" ? "Préconisation d’équipe" : "Piste métier"}
      </p>
      <h3 className="mt-2 text-base font-extrabold text-gray-950">{play.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-gray-600">{play.problem}</p>
      <p className="mt-2 text-xs font-medium text-gray-500">Public : {play.audience}</p>
      <button
        type="button"
        onClick={() => onPick(play)}
        className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-[#0E1230] px-4 text-sm font-bold text-white"
      >
        Préparer la demande
      </button>
    </article>
  );
}

export function SurmesurePreconCards({ onPick }: { onPick: (play: SectorPlay) => void }) {
  const [data, setData] = useState<SurmesurePreconPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/dashboard/entreprise/formations/surmesure-preconisations")
      .then(async (res) => {
        const json = (await res.json()) as SurmesurePreconPayload & { error?: string };
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        if (!cancelled) setData(json);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Chargement impossible");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return <p className="text-sm text-rose-600">{error}</p>;
  }
  if (!data) {
    return <p className="text-sm text-gray-500">Préconisations…</p>;
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-extrabold text-gray-950">Pistes pour votre secteur</h2>
        <p className="mt-1 text-sm text-gray-500">
          {data.sectorLabel}
          {data.company.city ? ` · ${data.company.city}` : ""}. Ancrées dans les problèmes réels du métier, pas un
          catalogue générique.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.sectorPlays.map((play) => (
            <PlayCard key={play.id} play={play} tone="sector" onPick={onPick} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-extrabold text-gray-950">Préconisations d’équipe</h2>
        {data.tests.done ? (
          <>
            <p className="mt-1 text-sm text-gray-500">
              {data.tests.employeesWithScores} test{data.tests.employeesWithScores > 1 ? "s" : ""} Soft Skills sur{" "}
              {data.tests.employeesTotal} personne{data.tests.employeesTotal > 1 ? "s" : ""}.
            </p>
            {data.teamPlays.length ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.teamPlays.map((play) => (
                  <PlayCard key={play.id} play={play} tone="team" onPick={onPick} />
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-600">
                Les tests sont faits, sans écart prioritaire assez net. Partez d’une piste métier ci-dessus.
              </p>
            )}
          </>
        ) : (
          <div className="mt-3 rounded-[22px] border border-amber-200 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-950">
            Une préconisation ciblée (métiers, écarts, priorités d’équipe) sera possible dès que les tests seront
            effectués. En attendant, utilisez les pistes métier.
            <div className="mt-3">
              <Link href="/dashboard/entreprise/besoins-competences" className="font-semibold text-violet-800">
                Voir les besoins en compétences →
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
