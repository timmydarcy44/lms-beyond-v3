import type { SupabaseClient } from "@supabase/supabase-js";

import {
  containsForbiddenDisabilityTerms,
  isInternalAccommodationLabel,
} from "@/lib/handicap/share-trainer-guard";

const WORKPLACE_CATEGORIES = new Set(["locaux", "materiel", "rythme"]);

export type TutorWorkplaceAccommodation = {
  id: string;
  label: string;
  details: string | null;
  category: string;
};

/** Aménagements de poste visibles du tuteur : partage référente, jamais de RQTH sans consentement apprenant. */
export async function workplaceAccommodationsForTutor(
  db: SupabaseClient,
  learnerProfileId: string,
): Promise<{ items: TutorWorkplaceAccommodation[]; rqthDiscussable: boolean }> {
  const cases = await db
    .from("disability_cases")
    .select("id, rqth_share_consent_at, company_informed")
    .eq("person_profile_id", learnerProfileId)
    .in("status", ["plan", "active", "review"]);
  const rows = (cases.data ?? []) as Array<{
    id: string;
    rqth_share_consent_at?: string | null;
    company_informed?: boolean | null;
  }>;
  if (!rows.length) return { items: [], rqthDiscussable: false };
  const rqthDiscussable = rows.some((row) => Boolean(row.rqth_share_consent_at));
  const ids = rows.map((row) => row.id);
  const acc = await db
    .from("disability_accommodations")
    .select("id, label, details, category, shared_with_tutor_at, shared_with_trainer_at")
    .in("case_id", ids);
  const items: TutorWorkplaceAccommodation[] = [];
  for (const row of acc.data ?? []) {
    const shared = Boolean(row.shared_with_tutor_at);
    if (!shared) continue;
    if (isInternalAccommodationLabel(String(row.label ?? ""))) continue;
    if (!WORKPLACE_CATEGORIES.has(String(row.category))) continue;
    const label = String(row.label ?? "").trim();
    const details = row.details ? String(row.details) : null;
    const mentionsRqth =
      containsForbiddenDisabilityTerms(label) || containsForbiddenDisabilityTerms(details ?? "");
    if (mentionsRqth && !rqthDiscussable) continue;
    items.push({ id: String(row.id), label, details, category: String(row.category) });
  }
  return { items, rqthDiscussable };
}
