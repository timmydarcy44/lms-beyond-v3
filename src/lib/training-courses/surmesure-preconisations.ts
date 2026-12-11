import type { SupabaseClient } from "@supabase/supabase-js";
import { sentenceCaseTitle } from "@/lib/copy/sentence-case";
import { buildSkillsGapPayload } from "@/lib/entreprise/skills-gap-load";
import { resolveSectorPack, type SectorPlay } from "@/lib/training-courses/sector-plays";
import { loadSurMesureOrgContext, type SurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";

export type SurmesurePreconPayload = {
  company: SurMesureOrgContext;
  sectorLabel: string;
  sectorPlays: SectorPlay[];
  tests: {
    done: boolean;
    employeesTotal: number;
    employeesWithScores: number;
  };
  teamPlays: SectorPlay[];
};

export async function loadSurmesurePreconisations(
  service: SupabaseClient,
  input: { organizationId: string; viewer: { email?: string | null } },
): Promise<SurmesurePreconPayload> {
  const company = await loadSurMesureOrgContext(service, input.organizationId);
  const pack = resolveSectorPack(company);

  let employeesTotal = 0;
  let employeesWithScores = 0;
  let teamPlays: SectorPlay[] = [];

  try {
    const gaps = await buildSkillsGapPayload(service, {
      organizationId: input.organizationId,
      viewer: input.viewer,
    });
    employeesTotal = Number(gaps.stats?.employees_total ?? 0);
    employeesWithScores = Number(gaps.stats?.employees_with_scores ?? 0);
    const needs = (gaps.priority_needs ?? []).slice(0, 3);
    teamPlays = needs.map((need, index) => {
      const skill = String(need.skill ?? "").trim() || "compétence";
      const metier = String(need.metier_title ?? "").trim() || "l’équipe";
      const title = sentenceCaseTitle(`Renforcer ${skill} pour ${metier}`);
      return {
        id: `test-${need.id || index}`,
        title,
        problem: String(need.explanation ?? "").trim() || "Écart mesuré sur les tests Soft Skills de l’équipe.",
        audience: metier,
        brief: `Entreprise ${company.name}. Secteur : ${company.sector || pack.label}. Écart Soft Skills « ${skill} » sur le métier ${metier}. Concevoir une formation opérationnelle de 2 jours, titres en phrase (pas de majuscules décoratives). Public : ${metier}.`,
      };
    });
  } catch {
    teamPlays = [];
  }

  return {
    company,
    sectorLabel: pack.label,
    sectorPlays: pack.plays,
    tests: {
      done: employeesWithScores > 0,
      employeesTotal,
      employeesWithScores,
    },
    teamPlays: employeesWithScores > 0 ? teamPlays : [],
  };
}
