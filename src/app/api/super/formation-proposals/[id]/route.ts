import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { sendExpertProposalApprovedEmail } from "@/lib/emails/templates/expert-formation-proposal-emails";
import { FORMATION_PROPOSAL_SQL_HINT } from "@/lib/expert/formation-proposals";
import { persistProposalAiReview, mapProposalForAi } from "@/lib/expert/proposal-ai-review";
import { addProposalToCatalog } from "@/lib/expert/proposal-catalog";
import { missingRelation } from "@/lib/expert/care-auth";
import { expertFormationPublicPath } from "@/lib/expert/proposal-to-course";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


function revalidateProposal(expertId: string, formationKey: string) {
  revalidatePath("/super/formations-proposees");
  revalidatePath("/dashboard/expert/formations/proposer");
  revalidatePath(`/super/experts/${expertId}`);
  revalidatePath(`/experts/${expertId}`);
  revalidatePath(`/experts/${expertId}/formations/${formationKey}`);
  revalidatePath("/business/formations-entreprises");
  revalidatePath("/business/former-vos-equipes");
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const action =
    body?.action === "approve" || body?.action === "reject" || body?.action === "catalog" || body?.action === "ai"
      ? body.action
      : null;
  if (!action) return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  if (action === "ai") {
    const { data: row } = await db.from("expert_formation_proposals").select("*").eq("id", id).maybeSingle();
    if (!row) return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
    const mapped = mapProposalForAi(row as Record<string, unknown>);
    const review = await persistProposalAiReview(id, mapped);
    return NextResponse.json({ ok: true, aiReview: review });
  }

  if (action === "catalog") {
    const result = await addProposalToCatalog(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    const { data: row } = await db.from("expert_formation_proposals").select("expert_id,public_slug").eq("id", id).maybeSingle();
    if (row) revalidateProposal(String(row.expert_id), String(row.public_slug || id));
    if (result.slug) revalidatePath(`/business/formations/${result.slug}`);
    return NextResponse.json({ ok: true, slug: result.slug });
  }

  const addToCatalog = body?.addToCatalog === true;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 2000) : "";
  const patch = {
    status: action === "approve" ? "approved" : "rejected",
    review_note: note || null,
    reviewed_at: new Date().toISOString(),
  };
  let { data, error } = await db
    .from("expert_formation_proposals")
    .update(patch)
    .eq("id", id)
    .select("id,expert_id,public_slug,title")
    .maybeSingle();
  if (error && /reviewed_at|review_note|public_slug|column/i.test(error.message)) {
    ({ data, error } = await db
      .from("expert_formation_proposals")
      .update({ status: patch.status })
      .eq("id", id)
      .select("id,expert_id,title")
      .maybeSingle());
  }
  if (error) {
    return NextResponse.json(
      { error: missingRelation(error) ? FORMATION_PROPOSAL_SQL_HINT : error.message || "La décision n'a pas pu être enregistrée." },
      { status: 500 },
    );
  }
  if (!data) {
    return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
  }
  const publicSlug = "public_slug" in data ? String(data.public_slug || "") : "";
  let catalogSlug: string | null = null;
  if (action === "approve" && addToCatalog) {
    const catalog = await addProposalToCatalog(id);
    if (catalog.ok) catalogSlug = catalog.slug;
  }
  if (action === "approve") {
    const { data: expert } = await db
      .from("experts")
      .select("email,first_name,last_name,public_slug")
      .eq("id", data.expert_id)
      .maybeSingle();
    const expertName = [expert?.first_name, expert?.last_name].filter(Boolean).join(" ").trim();
    const expertPublic = String(expert?.public_slug || data.expert_id);
    const formationKey = publicSlug || data.id;
    await sendExpertProposalApprovedEmail({
      to: String(expert?.email ?? "").trim(),
      expertName,
      title: String(data.title ?? ""),
      publicHref: `${BYOUND_PUBLIC_ORIGIN}${expertFormationPublicPath(expertPublic, { publicSlug: formationKey, id: data.id })}`,
      addedToCatalog: Boolean(catalogSlug),
    });
  }
  revalidateProposal(String(data.expert_id), publicSlug || data.id);
  if (catalogSlug) revalidatePath(`/business/formations/${catalogSlug}`);
  return NextResponse.json({ ok: true, catalogSlug });
}
