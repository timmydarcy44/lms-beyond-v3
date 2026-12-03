"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { BpCharge, BpComputed, BpHypothesis } from "@/lib/business-plan/types";
import type { BpRealized } from "@/lib/business-plan/realized";

export type BpBoard = {
  exercices: Array<{ id: string; label: string; starts_on: string; ends_on: string; status: string }>;
  exercice: { id: string; label: string; starts_on: string; ends_on: string; status: string } | null;
  plan: BpComputed | null;
  hypotheses: BpHypothesis[];
  charges: BpCharge[];
  admissions: number[];
  realized: BpRealized | null;
  canEdit: boolean;
};

export function useBusinessPlan() {
  const search = useSearchParams();
  const exerciceId = search.get("exerciceId") ?? "";
  const [board, setBoard] = useState<BpBoard | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const response = await fetch(`/api/super/business-plan${exerciceId ? `?exerciceId=${exerciceId}` : ""}`);
    const json = (await response.json().catch(() => ({}))) as BpBoard & { error?: string };
    if (!response.ok) {
      setError(json.error || "Chargement impossible");
      return;
    }
    setBoard(json);
    setError("");
  }, [exerciceId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function save(body: Record<string, unknown>) {
    if (!board?.exercice || !board.canEdit) return;
    const response = await fetch("/api/super/business-plan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, exerciceId: board.exercice.id }),
    });
    const json = (await response.json().catch(() => ({}))) as BpBoard & { error?: string };
    if (!response.ok) {
      setError(json.error || "Enregistrement impossible");
      return;
    }
    setBoard(json);
  }

  return { board, error, save, reload, exerciceId: board?.exercice?.id ?? exerciceId };
}
