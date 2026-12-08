import { isEdgeCertified } from "@/lib/expert/expert-certification";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { listExpertFormationProposals } from "@/lib/expert/formation-proposals";
import { slotKindFromRule, type SlotKind } from "@/lib/expert/space-model";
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

export type PublicExpertBadge = {
  id: string;
  name: string;
  imageUrl: string | null;
  href: string | null;
};

export type PublicExpertSlot = {
  id: string;
  startsAt: string;
  endsAt: string;
  kind: SlotKind;
  location: string;
};

export type PublicExpertReview = {
  id: string;
  client: string;
  rating: number;
  body: string;
  mission: string;
};

export type PublicExpertProfile = {
  id: string;
  name: string;
  headline: string;
  regions: string[];
  specialties: string[];
  formats: string[];
  bio: string;
  photoUrl: string | null;
  certified: boolean;
  reviews: PublicExpertReview[];
  slots: PublicExpertSlot[];
  formations: PublicExpertFormation[];
  badges: PublicExpertBadge[];
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function formatPublicEuro(amount: number | null | undefined) {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return null;
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount);
}

function parseStoredBadges(raw: unknown): Array<{ id: string; name: string }> {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { id?: unknown; name?: unknown; title?: unknown };
    const id = text(row.id);
    const name = text(row.name) || text(row.title);
    if (!id && !name) return [];
    return [{ id: id || name, name: name || "Open Badge" }];
  });
}

async function loadBadgeCatalog(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  ids: string[],
) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map<string, { name: string; imageUrl: string | null }>();
  const { data, error } = await db.from("open_badges").select("id, name, title, image_url").in("id", unique);
  if (error) return new Map<string, { name: string; imageUrl: string | null }>();
  return new Map(
    (data ?? []).map((row) => [
      String(row.id),
      {
        name: text(row.name) || text(row.title) || "Open Badge",
        imageUrl: text(row.image_url) || null,
      },
    ]),
  );
}

function openSlots(slots: Array<PublicExpertSlot & { missionId: string | null }>) {
  const now = Date.now();
  return slots
    .filter((slot) => !slot.missionId && slot.kind !== "indisponible" && new Date(slot.startsAt).getTime() >= now)
    .slice(0, 8)
    .map(({ missionId: _missionId, ...slot }) => slot);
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
    const price =
      typeof (row.builder_snapshot as { general?: { price?: unknown } } | null)?.general?.price === "number"
        ? Number((row.builder_snapshot as { general?: { price?: number } }).general?.price)
        : null;
    items.push({
      id: String(row.id),
      title: text(general?.title) || text(row.title) || "Formation",
      summary: text(general?.subtitle),
      href: slug ? `/formations/${slug}` : "/formations",
      priceLabel: formatPublicEuro(price),
      formats: [],
      audience: "",
    });
  }
  return items;
}

export async function loadPublicExpertProfile(id: string): Promise<PublicExpertProfile | null> {
  const db = getServiceRoleClient();
  if (!db) return null;
  const selectFull =
    "id,first_name,last_name,headline,bio,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status,open_badges";
  const selectBase =
    "id,first_name,last_name,headline,bio,avatar_url,photo_url,specialties,formats_supported,regions,references,review_status,is_active,is_certified_beyond,certification_status";
  let { data, error } = await db.from("experts").select(selectFull).eq("id", id).maybeSingle();
  if (error && /open_badges/i.test(error.message)) {
    ({ data, error } = await db.from("experts").select(selectBase).eq("id", id).maybeSingle());
  }
  if (!data) {
    let byEmail = await db.from("experts").select(selectFull).ilike("email", id).maybeSingle();
    if (byEmail.error && /open_badges/i.test(byEmail.error.message)) {
      byEmail = await db.from("experts").select(selectBase).ilike("email", id).maybeSingle();
    }
    data = byEmail.data;
  }
  if (!data) return null;
  if (data.review_status === "rejected") return null;

  const expertId = String(data.id);
  const meta = parseRegistrationMeta(data.references);
  const name = [data.first_name, data.last_name].filter(Boolean).join(" ") || "Expert";
  const reviewQuery = await db
    .from("expert_reviews")
    .select("id,client_name,rating,body,mission_label")
    .eq("expert_id", expertId)
    .order("created_at", { ascending: false })
    .limit(3);
  const reviews: PublicExpertReview[] = reviewQuery.error
    ? []
    : (reviewQuery.data ?? []).map((review) => ({
        id: String(review.id),
        client: String(review.client_name ?? "Client"),
        rating: Number(review.rating) || 0,
        body: String(review.body ?? ""),
        mission: String(review.mission_label ?? ""),
      }));
  let slotQuery = await db
    .from("expert_slots")
    .select("id,starts_at,ends_at,location,mission_id,recurrence_rule")
    .eq("expert_id", expertId);
  if (slotQuery.error) {
    slotQuery = await db.from("expert_slots").select("id,starts_at,ends_at,location,mission_id").eq("expert_id", expertId);
  }
  const slots = slotQuery.error
    ? []
    : openSlots(
        (slotQuery.data ?? []).map((slot) => ({
          id: String(slot.id),
          startsAt: String(slot.starts_at),
          endsAt: String(slot.ends_at),
          kind: slotKindFromRule("recurrence_rule" in slot ? slot.recurrence_rule : null),
          location: String(slot.location ?? ""),
          missionId: slot.mission_id ? String(slot.mission_id) : null,
        })),
      );

  const proposals = (await listExpertFormationProposals(expertId))
    .filter((item) => item.status === "approved")
    .map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.presentation,
      href: `/contact?expert=${encodeURIComponent(expertId)}`,
      priceLabel: formatPublicEuro(item.priceEur),
      formats: item.formats,
      audience: item.audience,
    }));
  const courses = await loadLinkedCourses(db, expertId);
  const formations = [...courses];
  for (const proposal of proposals) {
    if (!formations.some((item) => item.title.toLowerCase() === proposal.title.toLowerCase())) {
      formations.push(proposal);
    }
  }

  const storedBadges = parseStoredBadges((data as { open_badges?: unknown }).open_badges);
  const catalog = await loadBadgeCatalog(db, storedBadges.map((item) => item.id));
  const badges: PublicExpertBadge[] = storedBadges.map((item) => {
    const visual = catalog.get(item.id);
    return {
      id: item.id,
      name: visual?.name || item.name,
      imageUrl: visual?.imageUrl ?? null,
      href: item.id ? `/business/open-badges` : null,
    };
  });

  return {
    id: expertId,
    name,
    headline: String(data.headline ?? ""),
    regions: (Array.isArray(data.regions) ? data.regions : meta?.geographic_zones ?? []) as string[],
    specialties: (Array.isArray(data.specialties) ? data.specialties : []) as string[],
    formats: (Array.isArray(data.formats_supported) ? data.formats_supported : []) as string[],
    bio: String(data.bio ?? meta?.bio_long ?? ""),
    photoUrl: String(data.photo_url || data.avatar_url || meta?.photo_url || "") || null,
    certified: isEdgeCertified(data),
    reviews,
    slots,
    formations,
    badges,
  };
}
