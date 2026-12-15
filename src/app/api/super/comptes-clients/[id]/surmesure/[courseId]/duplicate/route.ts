import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { SURMESURE_SELECT, SURMESURE_SELECT_CORE, slugifySurMesure } from "@/lib/training-courses/surmesure";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; courseId: string }> };

export async function POST(_request: Request, context: Ctx) {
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

  const src = loaded.data as Record<string, unknown>;
  const title = `${String(src.title || "Formation")} (copie)`;
  const payload: Record<string, unknown> = {
    slug: slugifySurMesure(title, orgId),
    title,
    short_description: src.short_description ?? null,
    long_description: src.long_description ?? null,
    domain: src.domain ?? null,
    duration: src.duration ?? null,
    level: src.level ?? null,
    formats: src.formats ?? ["Sur mesure"],
    objectives: src.objectives ?? [],
    skills: src.skills ?? [],
    prerequisites: src.prerequisites ?? null,
    audience: src.audience ?? [],
    specific_needs: src.specific_needs ?? null,
    intra_price: src.intra_price ?? null,
    inter_price: src.inter_price ?? null,
    max_intra_participants: src.max_intra_participants ?? 12,
    badge_name: src.badge_name ?? null,
    program_structure: src.program_structure ?? [],
    trainer_name: src.trainer_name ?? null,
    trainer_headline: src.trainer_headline ?? null,
    handicap_referent: src.handicap_referent ?? null,
    proposal_eval_before: src.proposal_eval_before ?? null,
    proposal_eval_during: src.proposal_eval_during ?? null,
    proposal_eval_after: src.proposal_eval_after ?? null,
    organization_id: orgId,
    source: "surmesure",
    is_active: true,
    proposal_status: "draft",
    proposed_at: null,
    proposal_program_hash: null,
    updated_at: new Date().toISOString(),
  };

  let inserted = await service.from("training_courses").insert(payload).select(SURMESURE_SELECT).single();
  if (inserted.error && /proposal_|proposed_at/i.test(inserted.error.message)) {
    delete payload.proposal_status;
    delete payload.proposed_at;
    delete payload.proposal_program_hash;
    delete payload.proposal_eval_before;
    delete payload.proposal_eval_during;
    delete payload.proposal_eval_after;
    inserted = await service.from("training_courses").insert(payload).select(SURMESURE_SELECT_CORE).single();
  }
  if (inserted.error || !inserted.data) {
    return NextResponse.json({ error: inserted.error?.message || "Duplication impossible" }, { status: 400 });
  }
  return NextResponse.json({ course: inserted.data });
}
