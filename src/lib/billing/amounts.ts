export type VatMode = "standard_20" | "formation_261_4_4" | "zero";

export const VAT_MODES: Array<{ id: VatMode; label: string; rateBps: number }> = [
  { id: "standard_20", label: "TVA 20 %", rateBps: 2000 },
  {
    id: "formation_261_4_4",
    label: "Exonérée (formation, art. 261-4-4° CGI)",
    rateBps: 0,
  },
  { id: "zero", label: "TVA 0 % (autre motif)", rateBps: 0 },
];

export function parseHtEurosToCents(raw: string): number | null {
  const cleaned = String(raw || "")
    .replace(/[€\u00a0\u202f]/g, "")
    .replace(/\s/g, "")
    .replace(",", ".")
    .trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

/** Reprend la TVA du devis : jamais de 20 % inventé. */
export function vatModeFromAmounts(htCents: number, tvaCents: number): VatMode {
  const ht = Math.round(Number(htCents) || 0);
  const tva = Math.round(Number(tvaCents) || 0);
  if (tva <= 0) return "formation_261_4_4";
  if (ht > 0 && Math.abs(tva - Math.round(ht * 0.2)) <= 1) return "standard_20";
  return "zero";
}

export function tvaCentsForMode(htCents: number, mode: VatMode): number {
  const ht = Math.round(Number(htCents) || 0);
  if (ht <= 0) return 0;
  if (mode === "standard_20") return Math.round(ht * 0.2);
  return 0;
}

export function amountsFromHt(
  htCents: number,
  mode: VatMode,
): { htCents: number; tvaCents: number; ttcCents: number } {
  const ht = Math.max(0, Math.round(Number(htCents) || 0));
  const tva = tvaCentsForMode(ht, mode);
  return { htCents: ht, tvaCents: tva, ttcCents: ht + tva };
}

export function vatLegalMention(mode: VatMode): string | null {
  if (mode === "formation_261_4_4") {
    return "TVA non applicable, art. 261-4-4° du CGI (formation professionnelle continue).";
  }
  if (mode === "zero") return "TVA 0 %.";
  return null;
}

export function isVatMode(value: unknown): value is VatMode {
  return value === "standard_20" || value === "formation_261_4_4" || value === "zero";
}

export function isSaleType(
  value: unknown,
): value is "formation" | "plateforme" | "open_badges" | "tests" {
  return (
    value === "formation" ||
    value === "plateforme" ||
    value === "open_badges" ||
    value === "tests"
  );
}
