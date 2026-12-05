import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { resolveEffectiveApprenantUserId } from "@/lib/control/learner-preview";
import {
  loadLearnerOfferProfile,
  rankPublicOffersForLearner,
} from "@/lib/offres/learner-offer-matching";
import {
  companyLabel,
  computeNextTier,
  isOfferNew,
  type LearnerOfferDto,
} from "@/lib/offres/offer-match-display";
import { listPublicOffers } from "@/lib/offres/public-offers";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function loadSavedSlugs(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  userId: string,
): Promise<Set<string>> {
  const { data, error } = await db
    .from("learner_saved_public_offers")
    .select("offer_slug")
    .eq("user_id", userId);
  if (error) return new Set();
  return new Set((data ?? []).map((row) => String((row as { offer_slug?: string }).offer_slug ?? "")));
}

export async function GET() {
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const db = getServiceRoleClient() ?? (await getServerClient());
  if (!db) return NextResponse.json({ error: "NO_DB_CLIENT" }, { status: 500 });

  const { userId } = await resolveEffectiveApprenantUserId(session.id);
  const [offers, profile, saved] = await Promise.all([
    listPublicOffers(db, { limit: 200 }),
    loadLearnerOfferProfile(db, userId),
    loadSavedSlugs(db, userId),
  ]);
  const ranked = rankPublicOffersForLearner(offers, profile);
  const dto: LearnerOfferDto[] = ranked.map((offer) => ({
    slug: offer.slug,
    title: offer.title,
    city: offer.city,
    contractType: offer.contractType,
    duration: offer.duration,
    startLabel: offer.startLabel,
    sector: offer.sector,
    cursus: offer.cursus,
    companyLabel: companyLabel(true, null, offer.sector),
    publishedAt: offer.publishedAt,
    isNew: isOfferNew(offer.publishedAt),
    match: offer.match,
    have: offer.have,
    need: offer.need,
    skills_have: offer.skills_have,
    skills_total: offer.skills_total,
    same_city: offer.same_city,
    cursus_compatible: offer.cursus_compatible,
    saved: saved.has(offer.slug),
    href: offer.href,
    applyHref: `/offres/${offer.slug}/postuler`,
  }));

  return NextResponse.json({
    offers: dto,
    nextTier: dto[0] ? computeNextTier(dto[0]) : null,
  });
}
