export type ObjectiveUnit = "currency_eur" | "percent" | "count" | "none";

export function objectiveProgressPct(
  start: number | null | undefined,
  current: number | null | undefined,
  target: number | null | undefined,
): number | null {
  if (current == null || target == null) return null;
  const from = start ?? 0;
  const span = target - from;
  if (span === 0) return current === target ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((current - from) / span) * 100)));
}

export function expectedProgressPct(
  decidedAt: string | null | undefined,
  dueDate: string | null | undefined,
  now = new Date(),
): number | null {
  if (!decidedAt || !dueDate) return null;
  const start = new Date(`${decidedAt.slice(0, 10)}T00:00:00`);
  const end = new Date(`${dueDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return null;
  const ratio = (now.getTime() - start.getTime()) / (end.getTime() - start.getTime());
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

export function remainingToTarget(current: number | null | undefined, target: number | null | undefined) {
  if (current == null || target == null) return null;
  return target - current;
}

export function formatFrNumber(value: number, unit: ObjectiveUnit = "count"): string {
  if (unit === "currency_eur") {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(value);
  }
  if (unit === "percent") {
    return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value)} %`;
  }
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value);
}

export function formatMeasureLine(input: {
  start: number | null;
  current: number | null;
  target: number | null;
  unit: ObjectiveUnit;
  metricLabel?: string | null;
  lastPeriodLabel?: string | null;
}): string | null {
  if (input.current == null || input.target == null) return null;
  const unit = input.unit;
  const from = input.start != null ? `${formatFrNumber(input.start, unit)} → ` : "";
  const last = input.lastPeriodLabel ? ` · dernière valeur : ${formatFrNumber(input.current, unit)} en ${input.lastPeriodLabel}` : "";
  return `${from}${formatFrNumber(input.target, unit)}${input.metricLabel ? ` ${input.metricLabel}` : ""}${last}`;
}

export function periodEndDate(periodStart: Date, checkpointMonths: number): Date {
  const end = new Date(periodStart);
  end.setMonth(end.getMonth() + Math.max(1, checkpointMonths));
  end.setDate(0);
  return end;
}

export function updateDueDate(periodEnd: Date): Date {
  const due = new Date(periodEnd);
  due.setDate(due.getDate() + 5);
  return due;
}

export function needsUpdate(input: {
  lastUpdateAt: string | null | undefined;
  checkpointMonths: number | null | undefined;
  decidedAt: string | null | undefined;
  status?: string | null;
  now?: Date;
}): boolean {
  if (input.status === "completed" || input.status === "cancelled") return false;
  const months = input.checkpointMonths && input.checkpointMonths > 0 ? input.checkpointMonths : 1;
  const now = input.now ?? new Date();
  if (!input.lastUpdateAt) return true;
  const last = new Date(input.lastUpdateAt);
  if (Number.isNaN(last.getTime())) return true;
  const periodStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  return last < periodStart;
}

export function monthsUntilDue(dueDate: string | null | undefined, now = new Date()): number | null {
  if (!dueDate) return null;
  const end = new Date(`${dueDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(0, (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth()));
}

export function buildPeriodBars(input: {
  decidedAt: string | null;
  dueDate: string | null;
  start: number | null;
  current: number | null;
  target: number | null;
  updates: Array<{ at: string; value: number }>;
  now?: Date;
}): Array<{ key: string; label: string; value: number | null; state: "past" | "current" | "future" }> {
  const now = input.now ?? new Date();
  const startDate = input.decidedAt ? new Date(`${input.decidedAt.slice(0, 10)}T00:00:00`) : new Date(now.getFullYear(), 0, 1);
  const endDate = input.dueDate ? new Date(`${input.dueDate.slice(0, 10)}T00:00:00`) : new Date(now.getFullYear(), 11, 1);
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const last = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
  const bars: Array<{ key: string; label: string; value: number | null; state: "past" | "current" | "future" }> = [];
  while (cursor <= last && bars.length < 12) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    const label = cursor.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "");
    const isCurrent = cursor.getFullYear() === now.getFullYear() && cursor.getMonth() === now.getMonth();
    const isFuture = cursor > now;
    const update = [...input.updates]
      .reverse()
      .find((row) => row.at.slice(0, 7) === key);
    bars.push({
      key,
      label,
      value: update?.value ?? (isFuture ? null : isCurrent ? input.current : null),
      state: isFuture ? "future" : isCurrent ? "current" : "past",
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return bars;
}

export function inferUnit(metricLabel?: string | null, title?: string | null): ObjectiveUnit {
  const hay = `${metricLabel ?? ""} ${title ?? ""}`.toLowerCase();
  if (/€|euro|ca |chiffre|facture|salaire/.test(hay)) return "currency_eur";
  if (/%|percent|remise|taux/.test(hay)) return "percent";
  if (!metricLabel && !/rendez-vous|client|appel|rdv/.test(hay)) return "none";
  return "count";
}
