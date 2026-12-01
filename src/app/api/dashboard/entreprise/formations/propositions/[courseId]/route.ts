import { NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getProposedSurMesureForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const { courseId } = await context.params;
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const result = await getProposedSurMesureForOrg(access.organizationId, courseId);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  if (!result.course) return NextResponse.json({ error: "Proposition introuvable" }, { status: 404 });
  return NextResponse.json({ course: result.course });
}
