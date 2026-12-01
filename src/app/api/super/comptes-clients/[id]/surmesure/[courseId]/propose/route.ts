import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { buildActivityRow } from "@/lib/control/policy";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { foreignClientsInProposal } from "@/lib/training-courses/proposal-guard";
import { SURMESURE_SELECT } from "@/lib/training-courses/surmesure";
import { isProposalMigrationError } from "@/lib/training-courses/surmesure-proposals";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; courseId: string }> };

export async function POST(request: NextRequest, context: Ctx) {
  const { id: orgId, courseId } = await context.params;
  const supabase = await getServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { confirmForeignClients?: boolean };

  const { data: existing, error: loadError } = await service
    .from("training_courses")
    .select(SURMESURE_SELECT)
    .eq("id", courseId)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .maybeSingle();

  if (loadError) return NextResponse.json({ error: loadError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Formation introuvable" }, { status: 404 });

  const foreignClients = await foreignClientsInProposal(
    service,
    orgId,
    existing as Record<string, unknown>,
  );
  if (foreignClients.length && !body.confirmForeignClients) {
    const names = foreignClients.join(", ");
    return NextResponse.json(
      {
        code: "foreign_client_mention",
        foreignClients,
        error: `Cette proposition mentionne ${names}. Vérifiez avant l’envoi.`,
      },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const { data: course, error } = await service
    .from("training_courses")
    .update({
      proposed_at: now,
      proposed_by: auth.user.id,
      proposal_status: "proposed",
      updated_at: now,
    })
    .eq("id", courseId)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .select(SURMESURE_SELECT)
    .single();

  if (error) {
    if (isProposalMigrationError(error.message)) {
      return NextResponse.json(
        {
          error:
            "Migration propositions non appliquée. Appliquez supabase/migrations/20261201120000_surmesure_client_proposal.sql",
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await service.from("training_course_proposal_notes").insert({
    training_course_id: courseId,
    organization_id: orgId,
    kind: "proposal",
    message: foreignClients.length ? `confirmé malgré : ${foreignClients.join(", ")}` : null,
    created_by: auth.user.id,
  });

  await service.from("org_activity").insert(
    buildActivityRow({
      orgId,
      actorUserId: auth.user.id,
      actorType: "byound_on_behalf",
      action: "surmesure_proposed",
      payload: { course_id: courseId, title: existing.title, foreignClients },
    }),
  );

  return NextResponse.json({ course });
}
