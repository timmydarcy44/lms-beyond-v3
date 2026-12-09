import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { FORMATION_PROPOSAL_SQL_HINT, getApprovedFormationProposal } from "@/lib/expert/formation-proposals";
import { missingRelation } from "@/lib/expert/care-auth";
import { nextExpertSlug, slugifyExpertName } from "@/lib/expert/public-slug";
import { proposalCatalogRow } from "@/lib/expert/proposal-to-course";
import { getServiceRoleClient } from "@/lib/supabase/server";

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
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const action =
    body?.action === "approve" || body?.action === "reject" || body?.action === "catalog" ? body.action : null;
  if (!action) return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  if (action === "catalog") {
    const { data: row, error: fetchError } = await db.from("expert_formation_proposals").select("*").eq("id", id).maybeSingle();
    if (fetchError || !row) return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
    if (String(row.status) !== "approved") {
      return NextResponse.json({ error: "Validez d’abord la formation." }, { status: 400 });
    }
    if (row.catalog_course_id) {
      const existing = await db.from("training_courses").select("slug").eq("id", row.catalog_course_id).maybeSingle();
      return NextResponse.json({ ok: true, slug: existing.data?.slug ?? null });
    }
    const { data: expert } = await db
      .from("experts")
      .select("id,first_name,last_name,headline,photo_url,avatar_url")
      .eq("id", row.expert_id)
      .maybeSingle();
    const proposal = await getApprovedFormationProposal(String(row.expert_id), String(row.public_slug || row.id));
    if (!proposal) return NextResponse.json({ error: "Proposition introuvable." }, { status: 404 });
    const takenRows = await db.from("training_courses").select("slug");
    const taken = new Set((takenRows.data ?? []).map((item) => String(item.slug ?? "")).filter(Boolean));
    const slug = nextExpertSlug(slugifyExpertName(proposal.title, ""), taken);
    const name = [expert?.first_name, expert?.last_name].filter(Boolean).join(" ").trim() || proposal.expertName;
    const insertRow = proposalCatalogRow({
      proposal,
      expert: {
        id: String(row.expert_id),
        name,
        firstName: String(expert?.first_name ?? ""),
        lastName: String(expert?.last_name ?? ""),
        headline: String(expert?.headline ?? ""),
        photoUrl: String(expert?.photo_url || expert?.avatar_url || "").trim() || null,
      },
      slug,
    });
    let inserted = await db.from("training_courses").insert(insertRow).select("id,slug").maybeSingle();
    if (inserted.error && /catalog_surfaces|source|organization_id|column|schema cache|PGRST/i.test(inserted.error.message)) {
      const fallback = { ...insertRow } as Record<string, unknown>;
      delete fallback.catalog_surfaces;
      delete fallback.source;
      delete fallback.organization_id;
      inserted = await db.from("training_courses").insert(fallback).select("id,slug").maybeSingle();
    }
    if (inserted.error || !inserted.data) {
      return NextResponse.json({ error: inserted.error?.message || "Ajout au catalogue impossible." }, { status: 500 });
    }
    const linked = await db
      .from("expert_formation_proposals")
      .update({ catalog_course_id: inserted.data.id })
      .eq("id", id);
    if (linked.error && !/catalog_course_id|column/i.test(linked.error.message)) {
      return NextResponse.json({ error: linked.error.message }, { status: 500 });
    }
    revalidateProposal(String(row.expert_id), String(row.public_slug || row.id));
    revalidatePath(`/business/formations/${slug}`);
    return NextResponse.json({ ok: true, slug });
  }

  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 2000) : "";
  const patch = {
    status: action === "approve" ? "approved" : "rejected",
    review_note: note || null,
    reviewed_at: new Date().toISOString(),
  };
  let { data, error } = await db.from("expert_formation_proposals").update(patch).eq("id", id).select("id,expert_id,public_slug").maybeSingle();
  if (error && /reviewed_at|review_note|public_slug|column/i.test(error.message)) {
    ({ data, error } = await db
      .from("expert_formation_proposals")
      .update({ status: patch.status })
      .eq("id", id)
      .select("id,expert_id")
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
  revalidateProposal(String(data.expert_id), publicSlug || data.id);
  return NextResponse.json({ ok: true });
}
