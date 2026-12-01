import { NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { listProposedSurMesureForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const result = await listProposedSurMesureForOrg(access.organizationId);
  if (result.error && !result.courses.length) {
    return NextResponse.json({ error: result.error, courses: [] }, { status: 200 });
  }
  return NextResponse.json({ courses: result.courses });
}
