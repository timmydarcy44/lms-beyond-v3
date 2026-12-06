import type { PulseDimension } from "@/lib/pulse/k-anonymity";
import { PULSE_K, round1 } from "@/lib/pulse/k-anonymity";

const LABELS: Record<PulseDimension, string> = {
  mood: "humeur",
  energy: "énergie",
  workload: "charge de travail",
  support: "soutien d’équipe",
  recognition: "reconnaissance",
};

export function moodCaption(value: number) {
  if (value < 2) return "Difficile";
  if (value < 2.8) return "Plutôt tendu";
  if (value < 3.5) return "Moyen";
  if (value < 4.2) return "Plutôt bien";
  return "Très bien";
}

export function trendDelta(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null) return null;
  return round1(current - previous);
}

export function trendWord(delta: number | null) {
  if (delta == null) return "stable";
  if (delta <= -0.3) return "en baisse";
  if (delta >= 0.3) return "en hausse";
  return "stable";
}

export type PulseAlert = {
  dimension: PulseDimension;
  kind: "drop3" | "low";
  title: string;
  body: string;
  catalogQuery: string;
};

export function buildAlerts(input: {
  series: Array<Partial<Record<PulseDimension, number | null>>>;
  latest: Partial<Record<PulseDimension, number | null>>;
}): PulseAlert[] {
  const alerts: PulseAlert[] = [];
  for (const dim of ["energy", "workload", "support", "recognition", "mood"] as PulseDimension[]) {
    const latest = input.latest[dim];
    if (latest != null && latest < 2.5) {
      alerts.push({
        dimension: dim,
        kind: "low",
        title: `${capitalize(LABELS[dim])} sous 2,5 / 5`,
        body: `La moyenne d’équipe est basse. Proposez un échange collectif, sans viser personne.`,
        catalogQuery: dim === "workload" ? "priorités" : dim === "energy" ? "charge" : "management",
      });
    }
    const last3 = input.series.slice(0, 3).map((row) => row[dim] ?? null);
    if (last3.length === 3 && last3.every((v) => v != null) && last3[0]! < last3[1]! && last3[1]! < last3[2]!) {
      alerts.push({
        dimension: dim,
        kind: "drop3",
        title: `${capitalize(LABELS[dim])} en baisse depuis 3 semaines`,
        body:
          dim === "workload"
            ? "Faites un point collectif sur les priorités de fin d’année."
            : "Observez la tendance avec l’équipe, sans individualiser.",
        catalogQuery: dim === "workload" ? "Gérer sa charge" : LABELS[dim],
      });
    }
  }
  return alerts;
}

export function employeeStreakMessage(history: Array<{ workload?: number; energy?: number; mood?: number }>) {
  const last3 = history.slice(0, 3);
  if (last3.length < 3) return null;
  if (last3.every((row) => (row.workload ?? 5) <= 2)) {
    return "Votre charge de travail est trop lourde depuis 3 semaines. Que faire ?";
  }
  if (last3.every((row) => (row.energy ?? 5) <= 2)) {
    return "Votre énergie est basse depuis 3 semaines. Que faire ?";
  }
  if (last3.every((row) => (row.mood ?? 5) <= 2)) {
    return "Vos semaines ont été difficiles trois fois de suite. Que faire ?";
  }
  return null;
}

export function climateSentence(input: {
  mood: number | null;
  workloadDelta: number | null;
  supportDelta: number | null;
}) {
  if (input.mood == null) return "Pas encore assez de réponses pour afficher un résultat anonyme.";
  const mood = moodCaption(input.mood);
  if ((input.workloadDelta ?? 0) <= -0.3) {
    return `Le climat est ${mood.toLowerCase()}, mais la charge de travail pèse.`;
  }
  if ((input.supportDelta ?? 0) >= 0.3) {
    return `Le climat est ${mood.toLowerCase()}. L’ambiance reste le point fort de l’équipe.`;
  }
  return `Le climat est ${mood.toLowerCase()}.`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function dimensionLabel(dim: PulseDimension) {
  return LABELS[dim];
}

export { PULSE_K };
