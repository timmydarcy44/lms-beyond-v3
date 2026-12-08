import { isEdgeCertified } from "@/lib/expert/expert-certification";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { listExpertFormationProposals } from "@/lib/expert/formation-proposals";
import {
  isPublicExpertPublishable,
  looksLikeEmail,
  looksLikeUuid,
  missingPublicExpertFields,
  type PublicExpertRequiredField,
} from "@/lib/expert/public-expert-gate";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type PublicExpertFormation = {
  id: string;
  title: string;
  summary: string;
  href: string | null;
  priceLabel: string | null;
  formats: string[];
  audience: string;
};

export type PublicExpertProfile = {
  id: string;
  publicSlug: string | null;
  name: string;
  firstName: string;
  lastName: string;
  headline: string;
  tagline: string;
  regions: string[];
  specialties: string[];
  formats: string[];
  bio: string;
  photoUrl: string | null;
  certified: boolean;
  verified: boolean;
  published: boolean;
  missing: PublicExpertRequiredField[];
  formations: PublicExpertFormation[];
};

const UUID_SELECT =
  "id,first_name,last_name,headline,bio,bio_long,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status,verified_at,public_slug,tagline";
const UUID_SELECT_FALLBACK =
  "id,first_name,last_name,headline,bio,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).map((item) => item.trim()).filter(Boolean) : [];
}

async function selectExpert(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  column: "id" | "public_slug",
  value: string,
) {
  let { data, error } = await db.from("experts").select(UUID_SELECT).eq(column, value).maybeSingle();
  if (error && /verified_at|public_slug|tagline|bio_long|column/i.test(error.message)) {
    ({ data, error } = await db.from("experts").select(UUID_SELECT_FALLBACK).eq(column, value).maybeSingle());
  }
  if (error) return null;
  return data;
}

async function loadLinkedCourses(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  expertId: string,
): Promise<PublicExpertFormation[]> {
  const { data, error } = await db
    .from("courses")
    .select("id, title, slug, status, builder_snapshot")
    .eq("status", "published")
    .limit(400);
  if (error) return [];
  const items: PublicExpertFormation[] = [];
  for (const row of data ?? []) {
    const general = (row.builder_snapshot as { general?: { instructor_ids?: unknown; subtitle?: string; title?: string } } | null)
      ?.general;
    const instructors = Array.isArray(general?.instructor_ids) ? general.instructor_ids.map(String) : [];
    if (!instructors.includes(expertId)) continue;
    const slug = text(row.slug);
    items.push({
      id: String(row.id),
      title: text(general?.title) || text(row.title) || "Formation",
      summary: text(general?.subtitle),
      href: slug ? `/formations/${slug}` : "/formations",
      priceLabel: null,
      formats: [],
      audience: "",
    });
  }
  return items;
}

function mapProfile(data: Record<string, unknown>): PublicExpertProfile {
  const meta = parseRegistrationMeta(data.references);
  const firstName = text(data.first_name);
  const lastName = text(data.last_name);
  const bio = text(data.bio) || text(data.bio_long) || text(meta?.bio_long);
  const photoUrl = text(data.photo_url) || text(data.avatar_url) || text(meta?.photo_url) || null;
  const specialties = asStringList(data.specialties);
  const formats = asStringList(data.formats_supported);
  const regions = asStringList(data.regions).length ? asStringList(data.regions) : asStringList(meta?.geographic_zones);
  const tagline = text(data.tagline);
  const requireTagline = Object.prototype.hasOwnProperty.call(data, "tagline");
  const missing = missingPublicExpertFields({
    firstName,
    lastName,
    headline: text(data.headline),
    tagline,
    bio,
    photoUrl,
    specialties,
    formats,
    regions,
    verifiedAt: text(data.verified_at) || null,
    requireTagline,
  });
  const verified = Boolean(text(data.verified_at));
  return {
    id: String(data.id),
    publicSlug: text(data.public_slug) || null,
    name: [firstName, lastName].filter(Boolean).join(" ") || "Expert",
    firstName,
    lastName,
    headline: text(data.headline),
    tagline,
    regions,
    specialties,
    formats,
    bio,
    photoUrl,
    certified: isEdgeCertified(data),
    verified,
    published: isPublicExpertPublishable({
      firstName,
      lastName,
      headline: text(data.headline),
      tagline,
      bio,
      photoUrl,
      specialties,
      formats,
      regions,
      verifiedAt: text(data.verified_at) || null,
      requireTagline,
    }),
    missing,
    formations: [],
  };
}

export async function loadPublicExpertRecord(key: string): Promise<{
  profile: PublicExpertProfile;
  redirectSlug?: string;
} | null> {
  if (looksLikeEmail(key)) return null;
  const db = getServiceRoleClient();
  if (!db) return null;
  let data: Record<string, unknown> | null = null;
  if (looksLikeUuid(key)) {
    data = (await selectExpert(db, "id", key)) as Record<string, unknown> | null;
    if (data) {
      const slug = text(data.public_slug);
      if (slug) return { profile: mapProfile(data), redirectSlug: slug };
    }
  } else {
    data = (await selectExpert(db, "public_slug", key)) as Record<string, unknown> | null;
  }
  if (!data) return null;
  const profile = mapProfile(data);
  const proposals = (await listExpertFormationProposals(profile.id))
    .filter((item) => item.status === "approved")
    .map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.presentation,
      href: `/experts/${profile.publicSlug || profile.id}#demande`,
      priceLabel: null,
      formats: item.formats,
      audience: item.audience,
    }));
  const courses = await loadLinkedCourses(db, profile.id);
  const formations = [...courses];
  for (const proposal of proposals) {
    if (!formations.some((item) => item.title.toLowerCase() === proposal.title.toLowerCase())) {
      formations.push(proposal);
    }
  }
  return { profile: { ...profile, formations } };
}

export function publicExpertJsonSafe(profile: PublicExpertProfile) {
  const json = JSON.stringify(profile);
  return {
    json,
    hasDailyRate: /daily_rate|dailyRate/i.test(json),
    hasEmail: /@/.test(json) && /email/i.test(json),
  };
}
