import {
  LEARNING_BANDS,
  LIST_LEARNING_UNIT_CENTS,
  applyCommitment,
  learningBandFor,
  recruitmentPlan,
  rhBandFor,
} from "@/lib/edge-site/pricing/catalog";
import type { LearningQuoteMeta, Quote, QuoteInput, QuoteLine } from "@/lib/edge-site/pricing/types";

function clampCount(value: number): number {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.floor(value);
}

export type LearningComputation =
  | { kind: "quote"; requested: number }
  | {
      kind: "priced";
      requested: number;
      billedLicences: number;
      spareLicences: number;
      unitCents: number;
      monthlyCents: number;
      volumeDiscountPct: number;
    };

export function computeLearning(requestedRaw: number): LearningComputation {
  const requested = clampCount(requestedRaw);
  const own = learningBandFor(requested);
  if (own.unitCents == null) {
    return { kind: "quote", requested };
  }

  let bestLicences = requested;
  let bestUnit = own.unitCents;
  let bestCost = requested * own.unitCents;

  for (const band of LEARNING_BANDS) {
    if (band.unitCents == null || band.min <= requested) continue;
    const cost = band.min * band.unitCents;
    if (cost < bestCost) {
      bestCost = cost;
      bestLicences = band.min;
      bestUnit = band.unitCents;
    }
  }

  const volumeDiscountPct = ((LIST_LEARNING_UNIT_CENTS - bestUnit) / LIST_LEARNING_UNIT_CENTS) * 100;

  return {
    kind: "priced",
    requested,
    billedLicences: bestLicences,
    spareLicences: bestLicences - requested,
    unitCents: bestUnit,
    monthlyCents: bestCost,
    volumeDiscountPct,
  };
}

export function buildQuote(input: QuoteInput): Quote {
  const employees = clampCount(input.employees);
  const flexible = input.commitment === "flexible";
  const lines: QuoteLine[] = [];
  let learningMeta: LearningQuoteMeta | undefined;

  if (input.rh) {
    const band = rhBandFor(employees);
    const monthly = band.monthlyCents == null ? null : applyCommitment(band.monthlyCents, flexible);
    lines.push({
      module: "rh",
      label: "Byound RH",
      monthlyCents: monthly,
      detail: band.label,
    });
  }

  if (input.learning.enabled) {
    const computed = computeLearning(input.learning.learners);
    if (computed.kind === "quote") {
      lines.push({
        module: "learning",
        label: "Byound Learning",
        monthlyCents: null,
        detail: "Au-delà de 2 500 apprenants",
      });
      learningMeta = {
        requested: computed.requested,
        billedLicences: computed.requested,
        spareLicences: 0,
        unitCents: 0,
        volumeDiscountPct: 0,
      };
    } else {
      lines.push({
        module: "learning",
        label: "Byound Learning",
        monthlyCents: applyCommitment(computed.monthlyCents, flexible),
        detail: `${computed.billedLicences} licence${computed.billedLicences > 1 ? "s" : ""}`,
      });
      learningMeta = {
        requested: computed.requested,
        billedLicences: computed.billedLicences,
        spareLicences: computed.spareLicences,
        unitCents: applyCommitment(computed.unitCents, flexible),
        volumeDiscountPct: computed.volumeDiscountPct,
      };
    }
  }

  if (input.recruitment.enabled) {
    const plan = recruitmentPlan(input.recruitment.plan);
    lines.push({
      module: "recruitment",
      label: `Byound Recruitment ${plan.label}`,
      monthlyCents: applyCommitment(plan.monthlyCents, flexible),
      detail: `${plan.simultaneousOffers} offres simultanées · ${plan.evaluationsPerMonth} évaluations / mois`,
    });
  }

  const priced = lines.filter((line) => line.monthlyCents != null).map((line) => line.monthlyCents as number);
  const monthlyCents = priced.reduce((sum, value) => sum + value, 0);

  return {
    lines,
    monthlyCents,
    yearlyCents: monthlyCents * 12,
    needsQuote: lines.length === 0 || lines.some((line) => line.monthlyCents == null),
    learning: learningMeta,
  };
}

export function quoteSearchParams(input: QuoteInput, quote: Quote): URLSearchParams {
  const params = new URLSearchParams();
  params.set("employees", String(clampCount(input.employees)));
  params.set("commitment", input.commitment);
  params.set("rh", input.rh ? "1" : "0");
  params.set("learning", input.learning.enabled ? "1" : "0");
  if (input.learning.enabled) {
    params.set("learners", String(clampCount(input.learning.learners)));
    if (quote.learning) {
      params.set("learning_licences", String(quote.learning.billedLicences));
    }
  }
  params.set("recruitment", input.recruitment.enabled ? "1" : "0");
  if (input.recruitment.enabled) params.set("recruitment_plan", input.recruitment.plan);
  if (quote.needsQuote) params.set("needs_quote", "1");
  params.set("monthly_cents", String(quote.monthlyCents));
  params.set("yearly_cents", String(quote.yearlyCents));
  params.set("source", "tarifs");
  return params;
}

export function demoHrefWithQuote(demoPath: string, input: QuoteInput, quote: Quote): string {
  const hashIndex = demoPath.indexOf("#");
  const path = hashIndex >= 0 ? demoPath.slice(0, hashIndex) : demoPath;
  const hash = hashIndex >= 0 ? demoPath.slice(hashIndex) : "";
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}${quoteSearchParams(input, quote).toString()}${hash}`;
}
