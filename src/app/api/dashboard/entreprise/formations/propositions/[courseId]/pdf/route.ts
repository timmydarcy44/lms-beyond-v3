import { NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getServiceRoleClient } from "@/lib/supabase/server";
import {
  buildSurMesureProposalPdf,
  proposalPdfFilename,
} from "@/lib/training-courses/surmesure-proposal-pdf";
import { getOrgSurMesureCourseForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const { courseId } = await context.params;
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const result = await getOrgSurMesureCourseForOrg(access.organizationId, courseId);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  if (!result.course) return NextResponse.json({ error: "Fiche formation introuvable" }, { status: 404 });

  const service = getServiceRoleClient();
  const { data: org } = service
    ? await service.from("organizations").select("name").eq("id", access.organizationId).maybeSingle()
    : { data: null };

  const pdf = buildSurMesureProposalPdf({
    course: result.course,
    organizationName: org?.name || "Votre organisation",
  });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${proposalPdfFilename(result.course)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
