import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { SURMESURE_SELECT, SURMESURE_SELECT_CORE } from "@/lib/training-courses/surmesure";
import {
  buildSurMesureProposalPdf,
  proposalPdfFilename,
} from "@/lib/training-courses/surmesure-proposal-pdf";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; courseId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId, courseId } = await context.params;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  let loaded = await service
    .from("training_courses")
    .select(SURMESURE_SELECT)
    .eq("id", courseId)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .maybeSingle();
  if (loaded.error && /proposed_at|proposal_status/i.test(loaded.error.message)) {
    loaded = await service
      .from("training_courses")
      .select(SURMESURE_SELECT_CORE)
      .eq("id", courseId)
      .eq("organization_id", orgId)
      .eq("source", "surmesure")
      .maybeSingle();
  }
  if (loaded.error || !loaded.data) {
    return NextResponse.json({ error: "Formation introuvable" }, { status: 404 });
  }

  const { data: org } = await service.from("organizations").select("name").eq("id", orgId).maybeSingle();
  const pdf = buildSurMesureProposalPdf({
    course: loaded.data as SurMesureCourse,
    organizationName: org?.name || "Organisation",
  });
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${proposalPdfFilename(loaded.data as SurMesureCourse)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
