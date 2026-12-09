import { isEdgeCertified } from "@/lib/expert/expert-certification";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { parseApproachPoints } from "@/lib/expert/public-specialties";
import { listExpertFormationProposals } from "@/lib/expert/formation-proposals";
import {
  isPublicExpertPublishable,
  looksLikeEmail,
  looksLikeUuid,
  missingPublicExpertFields,
  type PublicExpertRequiredField,
} from "@/lib/expert/public-expert-gate";
import { parseExpertExperiences, type ExpertExperience } from "@/lib/expert/expert-experiences";
import { firstSentence, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import { expertFormationPublicPath } from "@/lib/expert/proposal-to-course";
import { slugifyExpertName } from "@/lib/expert/public-slug";
import { getServiceRoleClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export type PublicExpertFormation = {
  id: string;
  title: string;
  summary: string;
  href: string | null;
  priceLabel: string | null;
  durationLabel: string | null;
  domain: string | null;
  badgeLabel: string | null;
  formats: string[];
  audience: string;
  coverUrl: string | null;
  tagline: string | null;
};

export type PublicExpertReview = {
  id: string;
  client: string;
  rating: number;
  body: string;
  mission: string;
};

export type PublicCatalogCard = {
  id: string;
  title: string;
  duration: string | null;
  format: string | null;
  href: string;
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
  languages: string[];
  formats: string[];
  bio: string;
  photoUrl: string | null;
  yearsExperience: string | null;
  approachPoints: Array<{ title: string; line: string }>;
  certified: boolean;
  verified: boolean;
  published: boolean;
  missing: PublicExpertRequiredField[];
  formations: PublicExpertFormation[];
  reviews: PublicExpertReview[];
  catalog: PublicCatalogCard[];
  stats: { sessions: number | null; rating: number | null; openBadges: number | null };
  experiences: ExpertExperience[];
};

const UUID_SELECT =
  "id,first_name,last_name,headline,bio,bio_long,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status,verified_at,public_slug,tagline,languages,approach_points,open_badges";
const UUID_SELECT_FALLBACK =
  "id,first_name,last_name,headline,bio,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status,verified_at,public_slug,open_badges";

function text(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  return "";
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (typeof value === "string" && value.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) return asStringList(parsed);
    } catch {
      /* ignore */
    }
  }
  return [];
}

type ExpertDb = NonNullable<Awaited<ReturnType<typeof getServiceRoleClientOrFallback>>>;

async function selectBy(db: ExpertDb, column: "id" | "public_slug", value: string) {
  let { data, error } = await db.from("experts").select(UUID_SELECT).eq(column, value).maybeSingle();
  if (error && /verified_at|public_slug|tagline|bio_long|languages|approach_points|open_badges|column|schema cache|PGRST/i.test(error.message)) {
    ({ data, error } = await db.from("experts").select(UUID_SELECT_FALLBACK).eq(column, value).maybeSingle());
  }
  if (error && /open_badges/i.test(error.message)) {
    ({ data, error } = await db
      .from("experts")
      .select(
        "id,first_name,last_name,headline,bio,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status,verified_at,public_slug",
      )
      .eq(column, value)
      .maybeSingle());
  }
  if (error) return null;
  return data as Record<string, unknown> | null;
}

async function findExpert(
  db: ExpertDb,
  rawKey: string,
): Promise<{ data: Record<string, unknown>; redirectSlug?: string } | null> {
  let key = rawKey.trim();
  try {
    key = decodeURIComponent(key).trim();
  } catch {
    /* keep raw */
  }
  if (!key || looksLikeEmail(key)) return null;
  if (looksLikeUuid(key)) {
    const data = await selectBy(db, "id", key);
    if (!data) return null;
    const slug = text(data.public_slug);
    if (slug) {
      const bySlug = await selectBy(db, "public_slug", slug);
      if (bySlug) return { data: bySlug, redirectSlug: slug };
    }
    return { data };
  }
  const exact = await selectBy(db, "public_slug", key) || await selectBy(db, "public_slug", key.toLowerCase());
  if (exact) return { data: exact };
  const loose = await db.from("experts").select(UUID_SELECT).ilike("public_slug", key).limit(1);
  if (!loose.error && loose.data?.[0]) return { data: loose.data[0] as Record<string, unknown> };
  const named = await db.from("experts").select(UUID_SELECT_FALLBACK).eq("review_status", "approved").limit(400);
  const match = (named.data ?? []).find((row) => {
    const slug = text(row.public_slug) || slugifyExpertName(text(row.first_name), text(row.last_name));
    return slug.toLowerCase() === key.toLowerCase();
  });
  return match ? { data: match as Record<string, unknown> } : null;
}

async function loadLinkedCourses(db: ExpertDb, expertId: string): Promise<PublicExpertFormation[]> {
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
      durationLabel: null,
      domain: null,
      badgeLabel: null,
      formats: [],
      audience: "",
      coverUrl: null,
      tagline: text(general?.subtitle) || null,
    });
  }
  return items;
}

function mapProfile(data: Record<string, unknown>): PublicExpertProfile {
  const meta = parseRegistrationMeta(data.references);
  const firstName = text(data.first_name);
  const lastName = text(data.last_name);
  const bio = stripMarkdownCopy(text(data.bio) || text(data.bio_long) || text(meta?.bio_long));
  const photoUrl = text(data.photo_url) || text(data.avatar_url) || text(meta?.photo_url) || null;
  const specialties = asStringList(data.specialties).length ? asStringList(data.specialties) : asStringList(meta?.domains);
  const formats = asStringList(data.formats_supported).length
    ? asStringList(data.formats_supported)
    : text(meta?.agenda_format) === "visio"
      ? ["Distanciel"]
      : text(meta?.agenda_format) === "presentiel"
        ? ["Présentiel"]
        : [];
  const regions = asStringList(data.regions).length ? asStringList(data.regions) : asStringList(meta?.geographic_zones);
  const tagline = text(data.tagline);
  const verifiedAt = text(data.verified_at) || (String(data.review_status ?? "") === "approved" ? "approved" : "");
  const languages = asStringList(data.languages).length ? asStringList(data.languages) : asStringList(meta?.languages);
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
    verifiedAt,
    reviewStatus: text(data.review_status) || null,
    requireTagline: true,
  });
  const verified = Boolean(verifiedAt);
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
    languages,
    formats,
    bio,
    photoUrl,
    yearsExperience: text(meta?.years_experience) || null,
    approachPoints: parseApproachPoints(data.approach_points),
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
      verifiedAt,
      reviewStatus: text(data.review_status) || null,
      requireTagline: true,
    }),
    missing,
    formations: [],
    reviews: [],
    catalog: [],
    stats: { sessions: null, rating: null, openBadges: badgeCount(data.open_badges) },
    experiences: parseExpertExperiences(data.references),
  };
}

function badgeCount(value: unknown) {
  if (!Array.isArray(value)) return null;
  const count = value.filter((item) => item != null && item !== "").length;
  return count > 0 ? count : null;
}

export async function loadPublicExpertRecord(key: string): Promise<{
  profile: PublicExpertProfile;
  redirectSlug?: string;
} | null> {
  if (looksLikeEmail(key)) return null;
  const db = await getServiceRoleClientOrFallback();
  if (!db) return null;
  const found = await findExpert(db, key);
  if (!found) return null;
  if (found.redirectSlug) return { profile: mapProfile(found.data), redirectSlug: found.redirectSlug };
  const data = found.data;
  const profile = mapProfile(data);
  const proposals = (await listExpertFormationProposals(profile.id).catch(() => []))
    .filter((item) => item.status === "approved")
    .map((item) => ({
      id: item.id,
      title: item.title,
      summary: stripMarkdownCopy(item.presentation),
      href: expertFormationPublicPath(profile.publicSlug || profile.id, item),
      priceLabel:
        item.indicativePriceHt != null
          ? `À partir de ${item.indicativePriceHt.toLocaleString("fr-FR")} € HT`
          : item.priceEur != null
            ? `À partir de ${item.priceEur.toLocaleString("fr-FR")} € HT`
            : null,
      durationLabel: item.durationLabel || null,
      domain: item.domain || null,
      badgeLabel: null,
      formats: item.formats,
      audience: item.audience,
      coverUrl: item.coverUrl,
      tagline: item.tagline || firstSentence(item.presentation),
    }));
  const courses = await loadLinkedCourses(db, profile.id).catch(() => [] as PublicExpertFormation[]);
  const formations = [...courses];
  for (const proposal of proposals) {
    if (!formations.some((item) => item.title.toLowerCase() === proposal.title.toLowerCase())) {
      formations.push(proposal);
    }
  }
  const extras = await loadPublicExtras(db, profile.id, profile.specialties).catch(() => ({
    reviews: [] as PublicExpertReview[],
    catalog: [] as PublicCatalogCard[],
    stats: { sessions: null as number | null, rating: null as number | null, openBadges: null as number | null },
  }));
  return {
    profile: {
      ...profile,
      formations,
      ...extras,
      stats: { ...extras.stats, openBadges: profile.stats.openBadges },
    },
  };
}

async function loadPublicExtras(db: ExpertDb,
  expertId: string,
  specialties: string[],
) {
  const reviewsQuery = await db
    .from("expert_reviews")
    .select("id,client_name,rating,body,mission_label,published,moderated_at,session_id,dossier_id")
    .eq("expert_id", expertId)
    .order("created_at", { ascending: false })
    .limit(20);
  const reviews: PublicExpertReview[] = (reviewsQuery.error ? [] : reviewsQuery.data ?? [])
    .filter((row) => row.published === true && Boolean(row.moderated_at) && Boolean(row.session_id || row.dossier_id))
    .map((row) => ({
      id: String(row.id),
      client: text(row.client_name) || "Client Byound",
      rating: Number(row.rating) || 0,
      body: text(row.body),
      mission: text(row.mission_label),
    }))
    .filter((row) => row.body && row.rating > 0);

  const dossiers = await db.from("formation_dossiers").select("id").eq("trainer_user_id", expertId);
  const sessions = dossiers.error ? 0 : (dossiers.data ?? []).length;
  const rating =
    reviews.length >= 1
      ? Math.round((reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length) * 10) / 10
      : null;

  const domains = [...new Set(specialties.map((item) => item.split(" › ")[0]?.trim()).filter(Boolean))];
  let catalog: PublicCatalogCard[] = [];
  if (domains.length) {
    const catalogQuery = await db
      .from("training_courses")
      .select("id,title,slug,duration,formats,domain,is_active")
      .eq("is_active", true)
      .limit(24);
    catalog = (catalogQuery.data ?? [])
      .filter((row) => {
        const domain = text(row.domain);
        return !domain || domains.some((item) => domain.toLowerCase().includes(item.toLowerCase()) || item.toLowerCase().includes(domain.toLowerCase()));
      })
      .slice(0, 6)
      .map((row) => ({
        id: String(row.id),
        title: text(row.title) || "Formation",
        duration: text(row.duration) || null,
        format: Array.isArray(row.formats) ? row.formats.map(String).filter(Boolean)[0] ?? null : text(row.formats) || null,
        href: text(row.slug) ? `/formations/${text(row.slug)}` : "/formations",
      }));
  }

  return {
    reviews,
    catalog,
    stats: { sessions: sessions || null, rating, openBadges: null },
  };
}

export async function loadPublishedPublicExpertPaths(): Promise<string[]> {
  const db = (await getServiceRoleClientOrFallback()) ?? getServiceRoleClient();
  if (!db) return [];
  const view = await db.from("public_expert_profiles").select("public_slug").not("public_slug", "is", null);
  if (!view.error) {
    return (view.data ?? []).map((row) => String(row.public_slug ?? "").trim()).filter(Boolean);
  }
  const fallback = await db
    .from("experts")
    .select("public_slug,verified_at,tagline,first_name,last_name,headline,bio,photo_url,avatar_url,specialties,formats_supported,regions")
    .not("verified_at", "is", null)
    .not("public_slug", "is", null)
    .limit(500);
  if (fallback.error) return [];
  return (fallback.data ?? [])
    .filter((row) =>
      isPublicExpertPublishable({
        firstName: text(row.first_name),
        lastName: text(row.last_name),
        headline: text(row.headline),
        tagline: text(row.tagline),
        bio: text(row.bio),
        photoUrl: text(row.photo_url) || text(row.avatar_url),
        specialties: asStringList(row.specialties),
        formats: asStringList(row.formats_supported),
        regions: asStringList(row.regions),
        verifiedAt: text(row.verified_at),
        requireTagline: true,
      }),
    )
    .map((row) => String(row.public_slug ?? "").trim())
    .filter(Boolean);
}

export function publicExpertJsonSafe(profile: PublicExpertProfile) {
  const json = JSON.stringify(profile);
  return {
    json,
    hasDailyRate: /daily_rate|dailyRate/i.test(json),
    hasEmail: /@/.test(json) && /email/i.test(json),
  };
}
