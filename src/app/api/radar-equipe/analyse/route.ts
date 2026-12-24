import { NextRequest, NextResponse } from "next/server";
import { getCurrentProfileWithAccess } from "@/lib/auth/profile";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { assertRadarManagerAccess } from "@/lib/radar-equipe/auth";
import { buildAnalysePage, buildJadeAnalysePage } from "@/lib/radar-equipe/build-analyse";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { user, profile } = await getCurrentProfileWithAccess();
  const equipe = request.nextUrl.searchParams.get("equipe")?.trim() || "all";
  const equipeId = equipe === "all" ? null : equipe;

  if (isJadeDemoEmail(user?.email) || isJadeDemoEmail(profile?.email)) {
    return NextResponse.json({ analyse: buildJadeAnalysePage(equipeId), demo: true });
  }

  if (!profile?.company_id) {
    return NextResponse.json({ error: "Entreprise non configurée" }, { status: 400 });
  }
  const access = await assertRadarManagerAccess(profile.company_id);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: 403 });
  }

  const service = getServiceRoleClient();
  if (!service) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  try {
    const analyse = await buildAnalysePage({
      service,
      organisationId: profile.company_id,
      viewerEmail: profile.email,
      equipeId,
    });
    return NextResponse.json({ analyse });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analyse impossible" },
      { status: 500 },
    );
  }
}
