export type PdcFunding = "pdc" | "opco" | "other";

export type PdcLine = {
  id: string;
  title: string;
  amountCents: number;
  funding: PdcFunding;
  source: "byound" | "external";
  issuedAt: string | null;
  participants: Array<{ id: string; name: string }>;
};

export type PdcSnapshot = {
  year: number;
  budgetCents: number;
  remainingCents: number;
  pdcSpentCents: number;
  opcoCents: number;
  lines: PdcLine[];
};

export function classifyFormationFunding(raw: string | null | undefined): PdcFunding {
  const value = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (value === "opco" || value === "subrogation" || value.includes("opco")) return "opco";
  if (
    !value ||
    value === "direct" ||
    value === "pdc" ||
    value === "entreprise" ||
    value === "fonds_propres"
  ) {
    return "pdc";
  }
  return "other";
}

export function computePdcLedger(input: {
  budgetCents: number;
  lines: Array<{ amountCents: number; funding: PdcFunding }>;
}): {
  budgetCents: number;
  pdcSpentCents: number;
  remainingCents: number;
  opcoCents: number;
} {
  const budgetCents = Math.max(0, Math.round(Number(input.budgetCents) || 0));
  let pdcSpentCents = 0;
  let opcoCents = 0;
  for (const line of input.lines) {
    const amount = Math.max(0, Math.round(Number(line.amountCents) || 0));
    if (line.funding === "opco") opcoCents += amount;
    else if (line.funding === "pdc") pdcSpentCents += amount;
  }
  return {
    budgetCents,
    pdcSpentCents,
    remainingCents: budgetCents - pdcSpentCents,
    opcoCents,
  };
}

export function eurosToCents(euros: string | number): number | null {
  if (typeof euros === "number") {
    if (!Number.isFinite(euros) || euros < 0) return null;
    return Math.round(euros * 100);
  }
  const normalized = String(euros ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}
