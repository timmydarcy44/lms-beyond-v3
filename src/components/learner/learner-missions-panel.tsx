"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { FollowDetailItem } from "@/components/salarie/follow-item-workspace";
import {
  SALARIE_CARD,
  SALARIE_PAGE_KICKER,
  SALARIE_PAGE_LEAD,
  SALARIE_PAGE_SHELL,
  SALARIE_PAGE_TITLE,
} from "@/lib/salarie/connect-nav";
import { cn } from "@/lib/utils";

type Mission = FollowDetailItem & {
  created_at?: string;
  updated_at?: string;
};

const KIND_LABEL: Record<string, string> = {
  objective: "Objectif",
  mission: "Mission",
  formation: "Formation",
};

export function LearnerMissionsPanel({ kicker = "Organisation" }: { kicker?: string }) {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/apprenant/missions");
      const payload = (await res.json().catch(() => ({}))) as {
        missions?: Mission[];
        error?: string;
      };
      if (!res.ok) {
        setError(payload.error ?? "Impossible de charger vos missions.");
        setMissions([]);
        return;
      }
      setMissions(payload.missions ?? []);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  return (
    <div className={SALARIE_PAGE_SHELL}>
      <section className="space-y-2">
        <p className={SALARIE_PAGE_KICKER}>{kicker}</p>
        <h1 className={SALARIE_PAGE_TITLE}>Mes missions</h1>
        <p className={SALARIE_PAGE_LEAD}>
          Objectifs, missions et formations décidés avec votre entreprise. Ouvrez une fiche pour
          envoyer une preuve écrite ou un fichier.
        </p>
      </section>

      {loading ? (
        <p className="mt-6 text-sm text-white/50">Chargement…</p>
      ) : error ? (
        <div className={cn(SALARIE_CARD, "mt-6 text-red-300")}>{error}</div>
      ) : missions.length === 0 ? (
        <div className={cn(SALARIE_CARD, "mt-6")}>
          <p className="text-sm text-white/60">Aucune mission pour le moment.</p>
          <p className="mt-2 text-xs text-white/40">
            Votre RH peut en ajouter depuis l&apos;onglet Entretiens et suivi.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {missions.map((mission) => (
            <li key={mission.id}>
              <Link
                href={`/dashboard/salarie/missions/${mission.id}`}
                className={cn(SALARIE_CARD, "block w-full text-left transition hover:border-white/20")}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-white">{mission.title}</p>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80">
                    {KIND_LABEL[mission.kind ?? "mission"] ?? "Mission"}
                  </span>
                </div>
                {mission.description ? (
                  <p className="mt-1 text-sm text-white/55">{mission.description}</p>
                ) : null}
                <p className="mt-3 text-xs text-white/40">
                    {mission.difficulty_text
                    ? "Difficulté signalée"
                    : mission.proof_submitted_at
                    ? "Preuve envoyée"
                    : mission.status === "completed"
                      ? "Terminé"
                      : "Ouvrir la fiche complète"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
