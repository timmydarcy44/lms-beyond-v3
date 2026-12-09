import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { notifyFormationProposal } from "@/lib/email/formation-proposal-notice";
import { sendExpertProposalPendingEmail } from "@/lib/emails/templates/expert-formation-proposal-emails";
import { persistProposalAiReview } from "@/lib/expert/proposal-ai-review";
import { FORMATION_PROPOSAL_SQL_HINT, requireExpertWriter } from "@/lib/expert/formation-proposals";
import { missingRelation } from "@/lib/expert/care-auth";
import { missingProposalColumn, parseProposalInput, proposalWritePayload } from "@/lib/expert/proposal-write";
import { nextExpertSlug, slugifyExpertName } from "@/lib/expert/public-slug";

export async function POST(request: NextRequest) {
  const gate = await requireExpertWriter();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = parseProposalInput((await request.json().catch(() => null)) as Record<string, unknown> | null);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const takenRows = await gate.db.from("expert_formation_proposals").select("public_slug").not("public_slug", "is", null);
  const taken = new Set((takenRows.data ?? []).map((row) => String(row.public_slug ?? "")).filter(Boolean));
  const publicSlug = nextExpertSlug(slugifyExpertName(parsed.title, ""), taken);

  const payload: Record<string, unknown> = {
    ...proposalWritePayload(parsed, { expert_id: gate.expertId, public_slug: publicSlug, status: "pending" }),
  };
  let inserted = await gate.db.from("expert_formation_proposals").insert(payload).select("id").maybeSingle();
  if (inserted.error && /program_structure|duration_label|duration_days|cover_url|public_slug|tagline|theme_experience|ai_review|pedagogy/i.test(inserted.error.message)) {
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
    inserted = await gate.db.from("expert_formation_proposals").insert(fallback).select("id").maybeSingle();
  }
  if (inserted.error || !inserted.data) {
    const hint = missingRelation(inserted.error) || missingProposalColumn(inserted.error);
    return NextResponse.json(
      { error: hint ? FORMATION_PROPOSAL_SQL_HINT : "La proposition n'a pas pu être enregistrée." },
      { status: 500 },
    );
  }

  const aiInput = {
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
  };
  await persistProposalAiReview(String(inserted.data.id), aiInput).catch(() => null);
  const mailed = await sendExpertProposalPendingEmail({
    to: gate.expertEmail,
    expertName: gate.expertName,
    title: parsed.title,
    durationLabel: parsed.durationLabel,
    formats: parsed.formats,
  });
  await notifyFormationProposal({
    expertName: gate.expertName,
    expertId: gate.expertId,
    title: parsed.title,
    priceEur: parsed.priceEur,
    formats: parsed.formats,
  });
  revalidatePath("/dashboard/expert/formations/proposer");
  revalidatePath(`/super/experts/${gate.expertId}`);
  revalidatePath("/super/formations-proposees");
  return NextResponse.json({ ok: true, mailed });
}
