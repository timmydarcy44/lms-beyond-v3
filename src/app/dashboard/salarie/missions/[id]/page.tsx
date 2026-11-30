"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { FollowItemWorkspace, type FollowDetailItem } from "@/components/salarie/follow-item-workspace";
import { SALARIE_PAGE_SHELL } from "@/lib/salarie/connect-nav";
import type { LeanFollowContext } from "@/lib/entreprise/follow-lean-context";

export default function SalarieMissionDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? "");
  const [mission, setMission] = useState<FollowDetailItem | null>(null);
  const [lean, setLean] = useState<LeanFollowContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void fetch(`/api/dashboard/apprenant/missions/${encodeURIComponent(id)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          mission?: FollowDetailItem;
          lean?: LeanFollowContext;
          error?: string;
        };
        if (!res.ok || !json.mission) throw new Error(json.error ?? "Introuvable");
        if (!cancelled) {
          setMission(json.mission);
          setLean(json.lean ?? null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Introuvable");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className={SALARIE_PAGE_SHELL}>
      {error ? (
        <div className="space-y-3">
          <Link href="/dashboard/salarie/missions" className="text-sm font-semibold text-white/55">
            ← Mes missions
          </Link>
          <p className="text-sm text-red-300">{error}</p>
        </div>
      ) : !mission ? (
        <p className="text-sm text-white/50">Chargement…</p>
      ) : (
        <FollowItemWorkspace
          item={mission}
          lean={lean}
          mode="employee"
          tone="dark"
          onUpdated={setMission}
        />
      )}
    </div>
  );
}
