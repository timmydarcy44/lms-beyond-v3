import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { notifyFormationProposal } from "@/lib/email/formation-proposal-notice";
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
  let { error } = await gate.db.from("expert_formation_proposals").insert(payload);
  if (error && /program_structure|duration_label|duration_days|cover_url|public_slug|tagline|theme_experience/i.test(error.message)) {
    const fallback = { ...payload };
    delete fallback.program_structure;
    delete fallback.duration_label;
    delete fallback.duration_days;
    delete fallback.cover_url;
    delete fallback.public_slug;
    delete fallback.tagline;
    delete fallback.theme_experience;
    ({ error } = await gate.db.from("expert_formation_proposals").insert(fallback));
  }
  if (error) {
    const hint = missingRelation(error) || missingProposalColumn(error);
    return NextResponse.json(
      { error: hint ? FORMATION_PROPOSAL_SQL_HINT : "La proposition n'a pas pu être enregistrée." },
      { status: 500 },
    );
  }

  const mailed = await notifyFormationProposal({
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
