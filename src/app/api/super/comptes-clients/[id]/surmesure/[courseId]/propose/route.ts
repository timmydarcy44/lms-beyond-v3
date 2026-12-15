import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { buildActivityRow } from "@/lib/control/policy";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { foreignClientsInProposal } from "@/lib/training-courses/proposal-guard";
import { hashProgramStructure } from "@/lib/training-courses/program-hash";
import { SURMESURE_SELECT, SURMESURE_SELECT_CORE } from "@/lib/training-courses/surmesure";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { isProposalMigrationError } from "@/lib/training-courses/surmesure-proposals";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; courseId: string }> };

export async function POST(request: NextRequest, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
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
  const programHash = hashProgramStructure(
    (existing as { program_structure?: TrainingProgramSection[] }).program_structure,
  );
  const payload = {
    proposed_at: now,
    proposed_by: auth.user.id,
    proposal_status: "proposed",
    proposal_program_hash: programHash,
    updated_at: now,
  };
  let { data: course, error } = await service
    .from("training_courses")
    .update(payload)
    .eq("id", courseId)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .select(SURMESURE_SELECT)
    .single();

  if (error && /proposal_program_hash/i.test(error.message)) {
    const withoutHash = { ...payload };
    delete withoutHash.proposal_program_hash;
    ({ data: course, error } = await service
      .from("training_courses")
      .update(withoutHash)
      .eq("id", courseId)
      .eq("organization_id", orgId)
      .eq("source", "surmesure")
      .select(SURMESURE_SELECT_CORE)
      .single());
  }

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
