import { getApprovedFormationProposal } from "@/lib/expert/formation-proposals";
import { nextExpertSlug, slugifyExpertName } from "@/lib/expert/public-slug";
import { proposalCatalogRow } from "@/lib/expert/proposal-to-course";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function addProposalToCatalog(proposalId: string): Promise<{ ok: true; slug: string | null } | { ok: false; error: string; status: number }> {
  const db = getServiceRoleClient();
  if (!db) return { ok: false, error: "Service indisponible", status: 503 };
  const { data: row, error: fetchError } = await db.from("expert_formation_proposals").select("*").eq("id", proposalId).maybeSingle();
  if (fetchError || !row) return { ok: false, error: "Proposition introuvable.", status: 404 };
  if (String(row.status) !== "approved") {
    return { ok: false, error: "Validez d’abord la formation.", status: 400 };
  }
  if (row.catalog_course_id) {
    const existing = await db.from("training_courses").select("slug").eq("id", row.catalog_course_id).maybeSingle();
    return { ok: true, slug: existing.data?.slug ? String(existing.data.slug) : null };
  }
  const { data: expert } = await db
    .from("experts")
    .select("id,first_name,last_name,headline,photo_url,avatar_url")
    .eq("id", row.expert_id)
    .maybeSingle();
  const proposal = await getApprovedFormationProposal(String(row.expert_id), String(row.public_slug || row.id));
  if (!proposal) return { ok: false, error: "Proposition introuvable.", status: 404 };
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
  if (inserted.error && /catalog_surfaces|source|organization_id|recognition_type|pedagogical_modality|methodology|price_on_quote|financing_modalities|contact_referent|handicap_referent|accroche_courte|column|schema cache|PGRST/i.test(inserted.error.message)) {
    const fallback = { ...insertRow } as Record<string, unknown>;
    delete fallback.catalog_surfaces;
    delete fallback.source;
    delete fallback.organization_id;
    delete fallback.recognition_type;
    delete fallback.recognition_detail;
    delete fallback.pedagogical_modality;
    delete fallback.pedagogical_modality_detail;
    delete fallback.methodology;
    delete fallback.price_on_quote;
    delete fallback.financing_modalities;
    delete fallback.contact_referent;
    delete fallback.handicap_referent;
    delete fallback.accroche_courte;
    inserted = await db.from("training_courses").insert(fallback).select("id,slug").maybeSingle();
  }
  if (inserted.error || !inserted.data) {
    return { ok: false, error: inserted.error?.message || "Ajout au catalogue impossible.", status: 500 };
  }
  const linked = await db.from("expert_formation_proposals").update({ catalog_course_id: inserted.data.id }).eq("id", proposalId);
  if (linked.error && !/catalog_course_id|column/i.test(linked.error.message)) {
    return { ok: false, error: linked.error.message, status: 500 };
  }
  return { ok: true, slug: String(inserted.data.slug ?? slug) };
}
