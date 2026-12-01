import { NextResponse } from "next/server";
import { buildActivityRow } from "@/lib/control/policy";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { notifyByoundProposalEvent } from "@/lib/training-courses/proposal-notify";
import { resolveProposalUiStatus } from "@/lib/training-courses/proposal-view";
import { SURMESURE_SELECT } from "@/lib/training-courses/surmesure";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ courseId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const { courseId } = await context.params;
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: existing, error: loadError } = await service
    .from("training_courses")
    .select(`${SURMESURE_SELECT}`)
    .eq("id", courseId)
    .eq("organization_id", access.organizationId)
    .eq("source", "surmesure")
    .not("proposed_at", "is", null)
    .maybeSingle();

  if (loadError) return NextResponse.json({ error: loadError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Proposition introuvable" }, { status: 404 });

  const ui = resolveProposalUiStatus(existing as SurMesureCourse);
  if (ui === "expired") {
    return NextResponse.json({ error: "Cette proposition n’est plus valable." }, { status: 409 });
  }
  if (ui === "accepted") {
    return NextResponse.json({ course: existing });
  }

  const now = new Date().toISOString();
  const { data: course, error } = await service
    .from("training_courses")
    .update({
      proposal_status: "accepted",
      proposal_accepted_at: now,
      updated_at: now,
    })
    .eq("id", courseId)
    .eq("organization_id", access.organizationId)
    .select(SURMESURE_SELECT)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await service.from("org_activity").insert(
    buildActivityRow({
      orgId: access.organizationId,
      actorUserId: access.userId,
      actorType: "client",
      action: "surmesure_accepted",
      payload: { course_id: courseId, title: existing.title },
    }),
  );

  const { data: org } = await service
    .from("organizations")
    .select("name, is_test")
    .eq("id", access.organizationId)
    .maybeSingle();

  await notifyByoundProposalEvent({
    isTestOrg: org?.is_test === true,
    organizationName: org?.name || "Organisation",
    courseTitle: String(existing.title ?? ""),
    kind: "accepted",
  });

  return NextResponse.json({ course });
}
