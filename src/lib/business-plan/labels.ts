import { addMonthKey } from "@/lib/business-plan/compute";

const MONTHS_SHORT = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];

export function monthParts(ym: string) {
  const year = Number(ym.slice(0, 4));
  const month = Number(ym.slice(5, 7));
  return { year, month, label: MONTHS_SHORT[month - 1] ?? ym };
}

export function formatMonthAxis(ym: string) {
  return monthParts(ym).label;
}

export function formatMonthPill(ym: string) {
  const { year, label } = monthParts(ym);
  return `${label} ${String(year).slice(2)}`;
}

export function formatMonthRange(months: string[]) {
  if (!months.length) return "";
  const groups: string[][] = [];
  for (const month of months) {
    const last = groups[groups.length - 1];
    if (last && addMonthKey(last[last.length - 1]!, 1) === month) last.push(month);
    else groups.push([month]);
  }
  return groups
    .map((group) => {
      if (group.length === 1) return formatMonthPill(group[0]!);
      const start = monthParts(group[0]!);
      const end = monthParts(group[group.length - 1]!);
      return `${start.label.replace(".", "")}. à ${end.label.replace(".", "").toLowerCase()}.`;
    })
    .join(" · ");
}

export function exerciceYearLabel(startsOn: string, endsOn: string) {
  return `${startsOn.slice(0, 4)}-${endsOn.slice(0, 4)}`;
}

export function peakMonthsCaption(months: string[], values: number[]) {
  const ranked = months
    .map((month, index) => ({ month, value: values[index] ?? 0 }))
    .sort((a, b) => b.value - a.value)
    .filter((item) => item.value > 0)
    .slice(0, 3);
  if (!ranked.length) return "Aucun pic identifié sur l’exercice.";
  const labels = ranked.map((item) => formatMonthAxis(item.month).replace(".", "").toLowerCase());
  if (labels.length === 1) return `Pic en ${labels[0]}.`;
  return `Pics en ${labels.slice(0, -1).join(", ")} et ${labels[labels.length - 1]}.`;
}
