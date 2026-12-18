/**
 * Mapping base → estimation (à signaler en revue) :
 * - cover : `training_courses.cover_url` (illustrations[0] en repli URL)
 * - niveau : `training_courses.level` (texte libre) → 1/2/3 seulement si lisible
 * - objectifs : `training_courses.objectives` (string[])
 * - prix : `inter_price` = par participant ; `intra_price` = groupe ;
 *   `price_on_quote` ou absence = sur devis. HT, euros.
 * - durée : `training_courses.duration` (texte). Heures seulement si parsable.
 */

export type PriceUnit = "participant" | "groupe" | "forfait";

export type EstimateModule = {
  id: string;
  title: string;
  level: 1 | 2 | 3 | null;
  durationLabel: string;
  hours: number | null;
  price: number | null;
  unit: PriceUnit | null;
};

export type EstimateInput = {
  modules: EstimateModule[];
  participantCount: number;
};

export type EstimateLine = {
  moduleId: string;
  title: string;
  level: 1 | 2 | 3 | null;
  durationLabel: string;
  unit: PriceUnit | null;
  price: number | null;
  lineTotal: number | null;
  perParticipant: number | null;
};

export type EstimateResult = {
  lines: EstimateLine[];
  totalHt: number | null;
  perParticipant: number | null;
  hasQuoteItems: boolean;
  allQuote: boolean;
  moduleCount: number;
  totalHours: number | null;
};

export function roundCentime(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatEurHt(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function parseModuleLevel(raw: string | null | undefined): 1 | 2 | 3 | null {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return null;
  if (/^(niveau\s*)?1\b/.test(s) || /^(débutant|debutant|beginner|acquisition|initiation)\b/.test(s)) {
    return 1;
  }
  if (/^(niveau\s*)?2\b/.test(s) || /^(intermédiaire|intermediaire|intermediate)\b/.test(s)) {
    return 2;
  }
  if (/^(niveau\s*)?3\b/.test(s) || /^(expert|advanced|spécialiste|specialiste|specialist)\b/.test(s)) {
    return 3;
  }
  return null;
}

/** Heures seulement si la durée les exprime (pas de conversion « 1 jour = 7 h » inventée). */
export function parseDurationHours(raw: string | null | undefined): number | null {
  const s = String(raw ?? "").trim().toLowerCase().replace(",", ".");
  if (!s) return null;
  const hourMin = s.match(/(\d+(?:\.\d+)?)\s*h(?:eures?)?(?:\s*(\d+)\s*(?:min|m)?)?/);
  const compact = !hourMin ? s.match(/^(\d+(?:\.\d+)?)h(\d+)$/) : null;
  const parsedHour = hourMin ?? compact;
  if (parsedHour) {
    const hours = Number(parsedHour[1]);
    const mins = parsedHour[2] ? Number(parsedHour[2]) : 0;
    if (!Number.isFinite(hours)) return null;
    return roundCentime(hours + mins / 60);
  }
  const minsOnly = s.match(/^(\d+)\s*(?:min|minutes?)$/);
  if (minsOnly) return roundCentime(Number(minsOnly[1]) / 60);
  return null;
}

export function resolveModulePricing(input: {
  inter_price?: number | null;
  intra_price?: number | null;
  price_on_quote?: boolean | null;
}): { price: number | null; unit: PriceUnit | null } {
  if (input.price_on_quote && input.inter_price == null && input.intra_price == null) {
    return { price: null, unit: null };
  }
  if (typeof input.inter_price === "number" && Number.isFinite(input.inter_price)) {
    return { price: input.inter_price, unit: "participant" };
  }
  if (typeof input.intra_price === "number" && Number.isFinite(input.intra_price)) {
    return { price: input.intra_price, unit: "groupe" };
  }
  return { price: null, unit: null };
}

export function computeEstimate(input: EstimateInput): EstimateResult {
  const count = Math.max(0, Math.floor(input.participantCount));
  const lines: EstimateLine[] = input.modules.map((mod) => {
    if (mod.price == null || mod.unit == null) {
      return {
        moduleId: mod.id,
        title: mod.title,
        level: mod.level,
        durationLabel: mod.durationLabel,
        unit: null,
        price: null,
        lineTotal: null,
        perParticipant: null,
      };
    }
    if (mod.unit === "participant") {
      const lineTotal = roundCentime(mod.price * count);
      return {
        moduleId: mod.id,
        title: mod.title,
        level: mod.level,
        durationLabel: mod.durationLabel,
        unit: mod.unit,
        price: mod.price,
        lineTotal,
        perParticipant: roundCentime(mod.price),
      };
    }
    const lineTotal = roundCentime(mod.price);
    return {
      moduleId: mod.id,
      title: mod.title,
      level: mod.level,
      durationLabel: mod.durationLabel,
      unit: mod.unit,
      price: mod.price,
      lineTotal,
      perParticipant: count > 0 ? roundCentime(mod.price / count) : null,
    };
  });

  const priced = lines.filter((line) => line.lineTotal != null);
  const hasQuoteItems = lines.some((line) => line.lineTotal == null);
  const allQuote = lines.length > 0 && priced.length === 0;
  const totalHt = allQuote || priced.length === 0 ? (allQuote ? null : 0) : roundCentime(priced.reduce((sum, line) => sum + (line.lineTotal ?? 0), 0));
  const empty = input.modules.length === 0;
  const hours = input.modules.map((mod) => mod.hours).filter((h): h is number => h != null);
  const totalHours = hours.length ? roundCentime(hours.reduce((a, b) => a + b, 0)) : null;

  return {
    lines,
    totalHt: empty ? null : totalHt,
    perParticipant: empty || totalHt == null || count === 0 ? null : roundCentime(totalHt / count),
    hasQuoteItems: empty ? false : hasQuoteItems,
    allQuote: empty ? false : allQuote,
    moduleCount: input.modules.length,
    totalHours: empty ? null : totalHours,
  };
}
