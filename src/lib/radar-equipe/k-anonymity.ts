/** Seuil k-anonymat : aucun effectif 1–4 n’est exposé au client. */
export const K_ANON = 5;

export type TrendDirection = "up" | "stable" | "down";

export function hideZeroCount(n: number): boolean {
  return !Number.isFinite(n) || n <= 0;
}

/** Effectif affiché (signaux faibles). Jamais un entier 1–4. */
export function formatKAnonHeadcount(n: number): { visible: false } | { visible: true; label: string } {
  if (hideZeroCount(n)) return { visible: false };
  if (n < K_ANON) {
    return {
      visible: true,
      label: "Concerne moins de 5 collaborateurs. Détail non affiché pour protéger l’anonymat.",
    };
  }
  return { visible: true, label: `${n} collaborateurs` };
}

/** Pastille d’écart : « n sous la cible » ou formulation masquée. */
export function formatUnderTargetPill(n: number): { visible: false } | { visible: true; pill: string } {
  if (hideZeroCount(n)) return { visible: false };
  if (n < K_ANON) return { visible: true, pill: "moins de 5 sous la cible" };
  return { visible: true, pill: `${n} sous la cible` };
}

export function trendLabelFr(trend: TrendDirection): string {
  if (trend === "up") return "en hausse";
  if (trend === "down") return "en baisse";
  return "stable";
}

export function trendFromCounts(current: number, previous: number): TrendDirection {
  const cur = Math.max(0, current);
  const prev = Math.max(0, previous);
  if (cur === prev) return "stable";
  const delta = cur - prev;
  if (Math.abs(delta) <= 1 && Math.max(cur, prev) < K_ANON) return "stable";
  return delta > 0 ? "up" : "down";
}

/** Entier renvoyé au client : null si 0 (masqué) ou si 1 ≤ n < k. */
export function exposeCount(n: number | null | undefined): number | null {
  if (n == null || !Number.isFinite(n) || n <= 0) return null;
  if (n < K_ANON) return null;
  return Math.floor(n);
}

export function teamFilterEnabled(diagnosticsCount: number): boolean {
  return diagnosticsCount >= K_ANON;
}
