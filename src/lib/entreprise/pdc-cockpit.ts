import { type PdcFunding } from "@/lib/entreprise/pdc";

export type { PdcFunding };

export type PdcActionStatus = "realized_invoiced" | "realized" | "planned_engaged" | "planned";

export type PdcCockpitFilter = "all" | "pdc" | "opco" | "hors_byound";

export type PdcNamedPerson = { id: string; name: string };

export type PdcActionDocument = {
  kind: string;
  label: string;
  href: string | null;
};

export type PdcCockpitInputAction = {
  id: string;
  title: string;
  source: "byound" | "external";
  kind: "invoice" | "signed_quote" | "external";
  funding: PdcFunding;
  amountCents: number;
  date: string | null;
  invoiceNumber?: string | null;
  quoteNumber?: string | null;
  organism?: string | null;
  dossierId?: string | null;
  dossierStatus?: string | null;
  participants: PdcNamedPerson[];
  durationMinutes: number | null;
  documents?: PdcActionDocument[];
  realized?: boolean;
};

export type PdcCockpitAction = {
  id: string;
  title: string;
  subtitle: string;
  date: string | null;
  funding: PdcFunding;
  source: "byound" | "external";
  status: PdcActionStatus;
  amountCents: number;
  participantCount: number;
  participants: PdcNamedPerson[];
  durationMinutes: number | null;
  invoiceNumber: string | null;
  quoteNumber: string | null;
  organism: string | null;
  dossierId: string | null;
  documents: PdcActionDocument[];
};

export type PdcBudgetHistoryEntry = {
  amountCents: number;
  previousAmountCents: number | null;
  actorName: string | null;
  createdAt: string;
};

export type PdcChartMonth = {
  month: number;
  label: string;
  consumedCumulative: number;
  engagedMonth: number;
  projectedCumulative: number;
  isFuture: boolean;
};

export type PdcCockpit = {
  year: number;
  orgId: string;
  availableYears: number[];
  hasEnvelope: boolean;
  budgetCents: number;
  consumedPdcCents: number;
  engagedPdcCents: number;
  availableCents: number;
  overspendCents: number;
  opcoCents: number;
  otherCents: number;
  investedCents: number;
  fundingSlices: Array<{ key: "pdc" | "opco" | "other"; cents: number }>;
  kpis: {
    realizedCount: number | null;
    realizedPdcCount: number | null;
    trainedCount: number | null;
    trainedPercent: number | null;
    hours: number | null;
    hoursPerTrained: number | null;
    averageCostCents: number | null;
  };
  chart: {
    months: PdcChartMonth[];
    envelopeCents: number;
    currentMonth: number;
  } | null;
  actions: PdcCockpitAction[];
  budgetHistory: PdcBudgetHistoryEntry[];
  readOnly: boolean;
  activeEmployeeCount: number;
};

export const PDC_MONTH_LABELS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] as const;

export const PDC_COLORS = {
  pdc: "#8B6CFF",
  opco: "#3DDC97",
  other: "#F5B544",
} as const;

function cents(value: unknown): number {
  const n = Math.round(Number(value) || 0);
  return Number.isFinite(n) ? n : 0;
}

function actionYear(iso: string | null, fallbackYear: number): number {
  if (!iso) return fallbackYear;
  const date = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return fallbackYear;
  return date.getFullYear();
}

function actionMonth(iso: string | null): number {
  if (!iso) return 0;
  const date = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return 0;
  return date.getMonth();
}

function isRealizedDossier(status: string | null | undefined): boolean {
  const value = String(status ?? "").trim().toLowerCase();
  return value === "fin" || value === "cloture";
}

function deriveStatus(action: PdcCockpitInputAction, now: Date): PdcActionStatus {
  if (action.kind === "invoice") return "realized_invoiced";
  if (action.kind === "signed_quote") return "planned_engaged";
  if (action.realized === true || isRealizedDossier(action.dossierStatus)) return "realized";
  if (action.realized === false) return "planned";
  if (action.date) {
    const date = new Date(action.date.length <= 10 ? `${action.date}T12:00:00` : action.date);
    if (!Number.isNaN(date.getTime()) && date.getTime() > now.getTime()) return "planned";
  }
  return "realized";
}

function subtitleFor(action: PdcCockpitInputAction): string {
  if (action.source === "external") {
    const organism = String(action.organism ?? "").trim();
    return organism ? `Hors Byound · ${organism}` : "Hors Byound · organisme";
  }
  if (action.kind === "invoice") {
    const number = String(action.invoiceNumber ?? "").trim();
    return number ? `Byound · facture ${number}` : "Byound · facture";
  }
  return "Byound · devis signé";
}

function compareDateDesc(a: string | null, b: string | null): number {
  const ta = a ? new Date(a).getTime() : 0;
  const tb = b ? new Date(b).getTime() : 0;
  return tb - ta;
}

/**
 * Cockpit PDC — fonction pure.
 * orgId est porté pour traçabilité ; le filtrage RLS se fait au chargement.
 *
 * Engagé vs consommé n’est pas une colonne métier : on le dérive
 * (devis/convention signés non facturés = engagé, factures émises = consommé).
 */
export function computePdcCockpit(year: number, orgId: string, input: {
  now?: Date;
  budgetCents: number | null;
  actions: PdcCockpitInputAction[];
  activeEmployeeCount: number;
  availableYears?: number[];
  budgetHistory?: PdcBudgetHistoryEntry[];
  readOnly?: boolean;
}): PdcCockpit {
  const now = input.now ?? new Date();
  const hasEnvelope = input.budgetCents != null;
  const budgetCents = hasEnvelope ? Math.max(0, cents(input.budgetCents)) : 0;
  const currentMonth =
    year < now.getFullYear() ? 11 : year > now.getFullYear() ? -1 : now.getMonth();

  const yearActions = input.actions.filter((action) => actionYear(action.date, year) === year);
  const mapped: PdcCockpitAction[] = yearActions
    .map((action) => {
      const status = deriveStatus(action, now);
      const participants = action.participants.filter((person) => person.name.trim());
      return {
        id: action.id,
        title: String(action.title ?? "").trim() || "Formation",
        subtitle: subtitleFor(action),
        date: action.date,
        funding: action.funding,
        source: action.source,
        status,
        amountCents: Math.max(0, cents(action.amountCents)),
        participantCount: participants.length,
        participants,
        durationMinutes: action.durationMinutes != null && action.durationMinutes > 0
          ? Math.round(action.durationMinutes)
          : null,
        invoiceNumber: action.invoiceNumber ?? null,
        quoteNumber: action.quoteNumber ?? null,
        organism: action.organism ?? null,
        dossierId: action.dossierId ?? null,
        documents: action.documents ?? [],
      };
    })
    .sort((a, b) => compareDateDesc(a.date, b.date));

  let consumedPdcCents = 0;
  let engagedPdcCents = 0;
  let opcoCents = 0;
  let otherCents = 0;
  const consumedByMonth = Array.from({ length: 12 }, () => 0);
  const engagedByMonth = Array.from({ length: 12 }, () => 0);

  for (const action of mapped) {
    const amount = action.amountCents;
    if (action.funding === "opco") opcoCents += amount;
    else if (action.funding === "other") otherCents += amount;
    if (action.funding !== "pdc") continue;
    const month = actionMonth(action.date);
    if (action.status === "realized_invoiced" || (action.source === "external" && action.status === "realized")) {
      consumedPdcCents += amount;
      consumedByMonth[month] += amount;
    } else if (action.status === "planned_engaged" || (action.source === "external" && action.status === "planned")) {
      engagedPdcCents += amount;
      engagedByMonth[month] += amount;
    } else if (action.status === "realized") {
      consumedPdcCents += amount;
      consumedByMonth[month] += amount;
    }
  }

  const availableCents = hasEnvelope ? budgetCents - consumedPdcCents - engagedPdcCents : 0;
  const overspendCents = availableCents < 0 ? Math.abs(availableCents) : 0;
  const pdcInvested = consumedPdcCents + engagedPdcCents;
  const fundingSlices = (
    [
      { key: "pdc" as const, cents: pdcInvested },
      { key: "opco" as const, cents: opcoCents },
      { key: "other" as const, cents: otherCents },
    ] as const
  ).filter((slice) => slice.cents > 0);
  const investedCents = pdcInvested + opcoCents + otherCents;

  const realized = mapped.filter(
    (action) => action.status === "realized" || action.status === "realized_invoiced",
  );
  const realizedCount = realized.length;
  const realizedPdcCount = realized.filter((action) => action.funding === "pdc").length;
  const trainedIds = new Set<string>();
  let hasNamedParticipants = false;
  for (const action of realized) {
    for (const person of action.participants) {
      hasNamedParticipants = true;
      trainedIds.add(person.id || person.name);
    }
  }
  const trainedCount = hasNamedParticipants ? trainedIds.size : null;
  const headcount = Math.max(0, Math.round(Number(input.activeEmployeeCount) || 0));
  const trainedPercent =
    trainedCount != null && headcount > 0
      ? Math.round((trainedCount / headcount) * 1000) / 10
      : null;

  let hoursSum = 0;
  let hoursKnown = false;
  for (const action of realized) {
    if (action.durationMinutes == null) continue;
    hoursKnown = true;
    const people = action.participantCount > 0 ? action.participantCount : 1;
    hoursSum += (action.durationMinutes / 60) * people;
  }
  const hours = hoursKnown ? Math.round(hoursSum * 10) / 10 : null;
  const hoursPerTrained =
    hours != null && trainedCount != null && trainedCount > 0
      ? Math.round((hours / trainedCount) * 10) / 10
      : null;
  const realizedHt = realized.reduce((sum, action) => sum + action.amountCents, 0);
  const averageCostCents =
    trainedCount != null && trainedCount > 0 && realizedHt > 0
      ? Math.round(realizedHt / trainedCount)
      : null;

  const pdcActions = mapped.filter((action) => action.funding === "pdc");
  const showChart = hasEnvelope && pdcActions.length > 0 && currentMonth >= 0;
  let chart: PdcCockpit["chart"] = null;
  if (showChart) {
    const consumedThroughNow = consumedByMonth.slice(0, currentMonth + 1).reduce((a, b) => a + b, 0);
    let consumedRun = 0;
    let engagedRun = 0;
    const months: PdcChartMonth[] = [];
    for (let month = 0; month < 12; month += 1) {
      consumedRun += consumedByMonth[month];
      engagedRun += engagedByMonth[month];
      months.push({
        month,
        label: PDC_MONTH_LABELS[month],
        consumedCumulative: month <= currentMonth ? consumedRun : consumedThroughNow,
        engagedMonth: engagedByMonth[month],
        projectedCumulative: consumedThroughNow + engagedRun,
        isFuture: month > currentMonth,
      });
    }
    chart = { months, envelopeCents: budgetCents, currentMonth };
  }

  const availableYears = Array.from(
    new Set([year, now.getFullYear(), ...(input.availableYears ?? [])]),
  )
    .filter((value) => Number.isInteger(value) && value >= 2000 && value <= 2100)
    .sort((a, b) => b - a);

  return {
    year,
    orgId,
    availableYears,
    hasEnvelope,
    budgetCents,
    consumedPdcCents,
    engagedPdcCents,
    availableCents,
    overspendCents,
    opcoCents,
    otherCents,
    investedCents,
    fundingSlices: [...fundingSlices],
    kpis: {
      realizedCount: realizedCount > 0 ? realizedCount : null,
      realizedPdcCount: realizedCount > 0 ? realizedPdcCount : null,
      trainedCount,
      trainedPercent,
      hours,
      hoursPerTrained,
      averageCostCents,
    },
    chart,
    actions: mapped,
    budgetHistory: input.budgetHistory ?? [],
    readOnly: Boolean(input.readOnly),
    activeEmployeeCount: headcount,
  };
}

export function emptyPdcCockpit(year: number, orgId = ""): PdcCockpit {
  return computePdcCockpit(year, orgId, {
    budgetCents: null,
    actions: [],
    activeEmployeeCount: 0,
  });
}

export function actionMatchesFilter(action: PdcCockpitAction, filter: PdcCockpitFilter): boolean {
  if (filter === "all") return true;
  if (filter === "pdc") return action.funding === "pdc";
  if (filter === "opco") return action.funding === "opco";
  return action.source === "external";
}
