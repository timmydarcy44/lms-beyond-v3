import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { notifyFormationProposal } from "@/lib/email/formation-proposal-notice";
import { sendExpertProposalPendingEmail } from "@/lib/emails/templates/expert-formation-proposal-emails";
import { persistProposalAiReview } from "@/lib/expert/proposal-ai-review";
import {
  expertCanEditProposal,
  FORMATION_PROPOSAL_SQL_HINT,
  requireExpertWriter,
  type FormationProposalStatus,
} from "@/lib/expert/formation-proposals";
import { missingRelation } from "@/lib/expert/care-auth";
import { missingProposalColumn, parseProposalInput, proposalWritePayload } from "@/lib/expert/proposal-write";

function asStatus(value: unknown): FormationProposalStatus {
  if (value === "approved" || value === "rejected" || value === "pending") return value;
  return "pending";
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireExpertWriter();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await context.params;
  const { data, error: fetchError } = await gate.db
    .from("expert_formation_proposals")
    .select("id,status")
    .eq("id", id)
    .eq("expert_id", gate.expertId)
    .maybeSingle();
  if (fetchError || !data) return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
  if (!expertCanEditProposal(asStatus(data.status))) {
    return NextResponse.json({ error: "Cette formation est validée. Vous pouvez seulement la consulter." }, { status: 403 });
  }
  const parsed = parseProposalInput((await request.json().catch(() => null)) as Record<string, unknown> | null);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const payload = proposalWritePayload(parsed, { status: "pending" });
  let { error } = await gate.db.from("expert_formation_proposals").update(payload).eq("id", id).eq("expert_id", gate.expertId);
  if (error && /program_structure|duration_label|duration_days|cover_url|public_slug|tagline|theme_experience|ai_review|pedagogy/i.test(error.message)) {
    const fallback = { ...payload };
    delete fallback.program_structure;
    delete fallback.duration_label;
    delete fallback.duration_days;
    delete fallback.cover_url;
    delete fallback.public_slug;
    delete fallback.tagline;
    delete fallback.theme_experience;
    delete fallback.ai_review;
    delete fallback.pedagogy;
    ({ error } = await gate.db.from("expert_formation_proposals").update(fallback).eq("id", id).eq("expert_id", gate.expertId));
  }
  if (error) {
    return NextResponse.json(
      { error: missingRelation(error) || missingProposalColumn(error) ? FORMATION_PROPOSAL_SQL_HINT : error.message },
      { status: 500 },
    );
  }
  await persistProposalAiReview(id, {
    title: parsed.title,
    tagline: parsed.tagline,
    presentation: parsed.presentation,
    objectives: parsed.objectives.join("\n"),
    prerequisites: parsed.prerequisites.join("\n"),
    audience: parsed.audiences.join("\n"),
    content: parsed.content,
    program: parsed.program,
    durationLabel: parsed.durationLabel,
    formats: parsed.formats,
  }).catch(() => null);
  const resubmit = asStatus(data.status) === "rejected";
  const mailed = resubmit
    ? await sendExpertProposalPendingEmail({
        to: gate.expertEmail,
        expertName: gate.expertName,
        title: parsed.title,
        durationLabel: parsed.durationLabel,
        formats: parsed.formats,
      })
    : false;
  if (resubmit) {
    await notifyFormationProposal({
      expertName: gate.expertName,
      expertId: gate.expertId,
      title: parsed.title,
      priceEur: parsed.priceEur,
      formats: parsed.formats,
    });
  }
  revalidatePath("/dashboard/expert/formations/proposer");
  revalidatePath(`/super/experts/${gate.expertId}`);
  revalidatePath("/super/formations-proposees");
  return NextResponse.json({ ok: true, mailed });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireExpertWriter();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await context.params;
  const { data, error: fetchError } = await gate.db
    .from("expert_formation_proposals")
    .select("id,status")
    .eq("id", id)
    .eq("expert_id", gate.expertId)
    .maybeSingle();
  if (fetchError || !data) return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
  if (!expertCanEditProposal(asStatus(data.status))) {
    return NextResponse.json({ error: "Une formation validée ne peut pas être supprimée." }, { status: 403 });
  }
  const { error } = await gate.db.from("expert_formation_proposals").delete().eq("id", id).eq("expert_id", gate.expertId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/dashboard/expert/formations/proposer");
  revalidatePath(`/super/experts/${gate.expertId}`);
  revalidatePath("/super/formations-proposees");
  return NextResponse.json({ ok: true });
}
