import { NextRequest, NextResponse } from "next/server";
import { buildActivityRow } from "@/lib/control/policy";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { notifyByoundProposalEvent } from "@/lib/training-courses/proposal-notify";
import { SURMESURE_SELECT } from "@/lib/training-courses/surmesure";
import { isProposalMigrationError } from "@/lib/training-courses/surmesure-proposals";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ courseId: string }> };

export async function POST(request: NextRequest, context: Ctx) {
  const { courseId } = await context.params;
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = (await request.json().catch(() => ({}))) as { message?: string };
  const message = String(body.message ?? "").trim();
  if (message.length < 8) {
    return NextResponse.json(
      { error: "Précisez la modification souhaitée (quelques mots au minimum)." },
      { status: 400 },
    );
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: existing, error: loadError } = await service
    .from("training_courses")
    .select("id, title")
    .eq("id", courseId)
    .eq("organization_id", access.organizationId)
    .eq("source", "surmesure")
    .not("proposed_at", "is", null)
    .maybeSingle();

  if (loadError) {
    if (isProposalMigrationError(loadError.message)) {
      return NextResponse.json({ error: loadError.message }, { status: 503 });
    }
    return NextResponse.json({ error: loadError.message }, { status: 500 });
  }
  if (!existing) return NextResponse.json({ error: "Proposition introuvable" }, { status: 404 });

  const now = new Date().toISOString();
  const { data: course, error } = await service
    .from("training_courses")
    .update({
      proposal_status: "change_requested",
      proposal_change_request: message,
      proposal_change_requested_at: now,
      proposal_change_requested_by: access.userId,
      updated_at: now,
    })
    .eq("id", courseId)
    .eq("organization_id", access.organizationId)
    .select(SURMESURE_SELECT)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await service.from("training_course_proposal_notes").insert({
    training_course_id: courseId,
    organization_id: access.organizationId,
    kind: "change_request",
    message,
    created_by: access.userId,
  });

  await service.from("org_activity").insert(
    buildActivityRow({
      orgId: access.organizationId,
      actorUserId: access.userId,
      actorType: "client",
      action: "surmesure_change_requested",
      payload: { course_id: courseId, title: existing.title, message },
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
    kind: "change_requested",
    message,
  });

  return NextResponse.json({ course });
}
