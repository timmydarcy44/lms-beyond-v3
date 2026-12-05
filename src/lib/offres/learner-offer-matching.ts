import type { SupabaseClient } from "@supabase/supabase-js";
import { foldSkillKey } from "@/lib/hard-skills/skill-catalog-policy";
import { scoreFromParts } from "@/lib/offres/offer-match-display";
import type { PublicOffer } from "@/lib/offres/public-offers";
import {
  fetchLatestSoftSkillsResult,
  isCompleteSoftSkillsScores,
  parseSoftSkillsScoreEntries,
} from "@/lib/soft-skills/resolve-soft-skills-result";

export type LearnerOfferProfile = {
  city: string | null;
  skills: string[];
  diplomas: string[];
};

export type RankedPublicOffer = PublicOffer & {
  match: number;
  reasons: string[];
  matchedSkills: string[];
  have: string[];
  need: string[];
  skills_have: number;
  skills_total: number;
  same_city: boolean;
  cursus_compatible: boolean;
  href: string;
};

function skillHit(learner: string[], offer: string): boolean {
  const key = foldSkillKey(offer);
  if (!key) return false;
  return learner.some((item) => {
    const folded = foldSkillKey(item);
    return folded === key || folded.includes(key) || key.includes(folded);
  });
}

function uniqueRequiredSkills(offer: PublicOffer): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const skill of [...offer.skills, ...offer.softSkills]) {
    const label = String(skill ?? "").trim();
    const key = foldSkillKey(label);
    if (!label || !key || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

export function citiesMatch(learnerCity: string | null | undefined, offerCity: string): boolean {
  const learner = foldSkillKey(learnerCity ?? "");
  const offer = foldSkillKey(offerCity);
  if (!learner || !offer) return false;
  return learner === offer || offer.includes(learner) || learner.includes(offer);
}

export function cursusMatches(offerCursus: string, diplomas: string[]): boolean {
  const cursus = foldSkillKey(offerCursus);
  if (!cursus) return false;
  return diplomas.some((item) => {
    const folded = foldSkillKey(item);
    return folded && (folded.includes(cursus) || cursus.includes(folded));
  });
}

export function scorePublicOfferForLearner(
  offer: PublicOffer,
  profile: LearnerOfferProfile,
): {
  score: number;
  reasons: string[];
  matchedSkills: string[];
  have: string[];
  need: string[];
  skills_have: number;
  skills_total: number;
  same_city: boolean;
  cursus_compatible: boolean;
} {
  const required = uniqueRequiredSkills(offer);
  const have = required.filter((skill) => skillHit(profile.skills, skill));
  const need = required.filter((skill) => !skillHit(profile.skills, skill));
  const same_city = citiesMatch(profile.city, offer.city);
  const cursus_compatible = cursusMatches(offer.cursus, profile.diplomas);

  const score = scoreFromParts({
    skillsHave: have.length,
    skillsTotal: required.length,
    sameCity: same_city,
    cursusCompatible: cursus_compatible,
  });

  const reasons: string[] = [];
  if (have.length) {
    reasons.push(`${have.length} compétence${have.length > 1 ? "s" : ""} en commun`);
  }
  if (same_city) reasons.push("Même ville");
  if (cursus_compatible) reasons.push("Cursus proche");

  return {
    score,
    reasons,
    matchedSkills: have,
    have,
    need,
    skills_have: have.length,
    skills_total: required.length,
    same_city,
    cursus_compatible,
  };
}

export function rankPublicOffersForLearner(
  offers: PublicOffer[],
  profile: LearnerOfferProfile,
): RankedPublicOffer[] {
  return offers
    .map((offer) => {
      const scored = scorePublicOfferForLearner(offer, profile);
      return {
        ...offer,
        match: scored.score,
        reasons: scored.reasons,
        matchedSkills: scored.matchedSkills,
        have: scored.have,
        need: scored.need,
        skills_have: scored.skills_have,
        skills_total: scored.skills_total,
        same_city: scored.same_city,
        cursus_compatible: scored.cursus_compatible,
        href: `/offres/${offer.slug}`,
      };
    })
    .sort((a, b) => b.match - a.match || b.publishedAt.localeCompare(a.publishedAt));
}

export async function loadLearnerOfferProfile(
  db: SupabaseClient,
  userId: string,
): Promise<LearnerOfferProfile> {
  const skills = new Set<string>();
  const diplomas: string[] = [];
  let city: string | null = null;

  const { data: profile } = await db
    .from("profiles")
    .select("city, hard_skills")
    .eq("id", userId)
    .maybeSingle();
  const row = (profile ?? {}) as { city?: string | null; hard_skills?: unknown };
  city = String(row.city ?? "").trim() || null;
  if (Array.isArray(row.hard_skills)) {
    for (const item of row.hard_skills) {
      const label = String(item ?? "").trim();
      if (label) skills.add(label);
    }
  }

  const latest = await fetchLatestSoftSkillsResult(db, userId, "scores");
  const scores = latest?.scores;
  if (isCompleteSoftSkillsScores(scores)) {
    for (const entry of parseSoftSkillsScoreEntries(scores).slice(0, 8)) {
      if (entry.skill) skills.add(entry.skill);
    }
  }

  const { data: diplomaRows } = await db
    .from("diplomes")
    .select("title, intitule")
    .eq("profile_id", userId)
    .limit(20);
  for (const item of diplomaRows ?? []) {
    const label = String(
      (item as { title?: string; intitule?: string }).title ||
        (item as { intitule?: string }).intitule ||
        "",
    ).trim();
    if (label) diplomas.push(label);
  }

  return { city, skills: [...skills], diplomas };
}
