import { NextResponse } from "next/server";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { buildJadeSkillsGapPayload } from "@/lib/demo/jade-dashboard-mocks";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { sentenceCaseTitle } from "@/lib/copy/sentence-case";
import { resolveSectorPack } from "@/lib/training-courses/sector-plays";
import { loadSurmesurePreconisations } from "@/lib/training-courses/surmesure-preconisations";
import { loadSurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if ("superAdminPreview" in access && access.superAdminPreview) {
    return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  }
  if ("configurationRequired" in access && access.configurationRequired) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  if (isJadeDemoEmail(access.viewer.email)) {
    const company = await loadSurMesureOrgContext(service, access.organizationId);
    const pack = resolveSectorPack(company);
    const jade = buildJadeSkillsGapPayload();
    const needs = (jade.priority_needs ?? []).slice(0, 3);
    return NextResponse.json({
      company,
      sectorLabel: pack.label,
      sectorPlays: pack.plays,
      tests: {
        done: (jade.stats?.employees_with_scores ?? 0) > 0,
        employeesTotal: jade.stats?.employees_total ?? 0,
        employeesWithScores: jade.stats?.employees_with_scores ?? 0,
      },
      teamPlays: needs.map((need, index) => {
        const skill = String(need.skill ?? "compétence");
        const metier = String(need.metier_title ?? "l’équipe");
        return {
          id: `jade-${need.id || index}`,
          title: sentenceCaseTitle(`Renforcer ${skill} pour ${metier}`),
          problem: String(need.explanation ?? "Écart mesuré sur les tests Soft Skills."),
          audience: metier,
          brief: `Écart Soft Skills « ${skill} » sur ${metier}. Formation opérationnelle, titres en phrase.`,
        };
      }),
    });
  }

  const payload = await loadSurmesurePreconisations(service, {
    organizationId: access.organizationId,
    viewer: access.viewer,
  });
  return NextResponse.json(payload);
}
