import {
  buildDiscObservation,
  buildIdmcObservation,
  buildSoftSkillsObservation,
} from "@/lib/apprenant/assessment-observations";
import { DISC_PROFILE_LABELS } from "@/lib/disc/disc-constants";
import { resolveDiscProfile } from "@/lib/disc/disc-scoring";
import type { EmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { AXES_LABELS, IDMC_AXIS_KEYS, type AxisKey } from "@/lib/idmc/idmc-display";

export type LeanFollowContext = {
  disc: { dominant: string; observation: string } | null;
  idmc: { strong: string; weak: string | null; observation: string } | null;
  soft: { top: string[]; develop: string[]; observation: string } | null;
  why: string;
  levers: string[];
};

/** Lecture seule des bilans existants — ne crée, ne modifie, ni ne supprime aucun test. */
export function buildLeanFollowContext(
  results: EmployeeTestResults | null | undefined,
  item: { title?: string | null; kind?: string | null; description?: string | null },
): LeanFollowContext {
  const haystack = `${item.title ?? ""} ${item.description ?? ""} ${item.kind ?? ""}`.toLowerCase();

  let disc: LeanFollowContext["disc"] = null;
  if (results?.disc) {
    const profile = resolveDiscProfile(results.disc);
    disc = {
      dominant: DISC_PROFILE_LABELS[profile.dominant],
      observation: buildDiscObservation(results.disc),
    };
  }

  let idmc: LeanFollowContext["idmc"] = null;
  if (results?.idmc_axes) {
    const ranked = IDMC_AXIS_KEYS.map((key) => ({
      key,
      label: AXES_LABELS[key],
      score: Number(results.idmc_axes?.[key] ?? 0),
    })).sort((a, b) => b.score - a.score);
    const strong = ranked[0];
    const weak = ranked[ranked.length - 1];
    idmc = {
      strong: strong ? `${strong.label} (${Math.round(strong.score)} %)` : "—",
      weak: weak && weak.key !== strong?.key ? `${weak.label} (${Math.round(weak.score)} %)` : null,
      observation: buildIdmcObservation(results.idmc_axes as Record<AxisKey, number>),
    };
  }

  const softSorted = [...(results?.soft_skills ?? [])].sort((a, b) => b.score - a.score);
  const soft: LeanFollowContext["soft"] = softSorted.length
    ? {
        top: softSorted.slice(0, 3).map((row) => row.skill),
        develop: [...softSorted].reverse().slice(0, 3).map((row) => row.skill),
        observation: buildSoftSkillsObservation(softSorted),
      }
    : null;

  const matchedSoft = softSorted.find((row) => haystack.includes(row.skill.toLowerCase().slice(0, 12)));
  const levers = [
    disc ? `S'appuyer sur le profil DISC ${disc.dominant}` : null,
    idmc?.weak ? `Travailler l'axe IDMC ${idmc.weak}` : idmc?.strong ? `Capitaliser sur ${idmc.strong}` : null,
    matchedSoft
      ? `Relier l'action à la compétence « ${matchedSoft.skill} »`
      : soft?.develop[0]
        ? `Prioriser la soft skill « ${soft.develop[0]} »`
        : null,
  ].filter(Boolean) as string[];

  const why = !disc && !idmc && !soft
    ? "Les bilans DISC, IDMC et soft skills n'ont pas encore été partagés. Le plan d'action reste à caler sur le prochain diagnostic."
    : matchedSoft
      ? `Cette action s'aligne sur le bilan : « ${matchedSoft.skill} » ressort dans les tests. On la travaille en lean : un écart, une action, une preuve.`
      : `Lean Byound : un écart issu des tests (DISC / IDMC / soft skills), une action suivie, une preuve. ${idmc?.weak ? `Écart prioritaire : ${idmc.weak}.` : disc ? `Style d'action : ${disc.dominant}.` : ""}`;

  return { disc, idmc, soft, why, levers };
}

export function leanContextPromptBlock(ctx: LeanFollowContext) {
  return `Profil déjà mesuré (lecture seule — tu n'inventes pas de scores, tu n'écrases aucun test) :
DISC : ${ctx.disc ? ctx.disc.dominant : "non renseigné"}
IDMC fort : ${ctx.idmc?.strong ?? "—"}
IDMC à renforcer : ${ctx.idmc?.weak ?? "—"}
Soft skills à développer : ${ctx.soft?.develop.join(", ") || "—"}
Aligne le plan d'action (objectifs, missions, formations) sur ces écarts. Une action = un écart.
Si le compte rendu contient une grille d'évaluation, les écarts de la grille priment : une mission par critère faible, en citant la note réelle.`;
}
