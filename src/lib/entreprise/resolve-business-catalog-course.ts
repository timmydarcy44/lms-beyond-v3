import type { BusinessTrainingItem } from "@/lib/enterprise/business-training-catalog";
import { fallbackSceneCover, matchBusinessCatalogCourse } from "@/lib/entreprise/match-business-catalog-cover";
import { enrichCoursePublic } from "@/lib/training-courses/catalog-fallback";
import { fetchPublicTrainingCourses, fetchTrainingCourseBySlug } from "@/lib/training-courses/queries";
import type { TrainingCoursePublic, TrainingCourseRow } from "@/lib/training-courses/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export function businessTrainingToCourse(item: BusinessTrainingItem): TrainingCoursePublic {
  const formats = item.format
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
  const row: TrainingCourseRow = {
    id: item.id,
    slug: item.id,
    title: item.title,
    short_description: item.subtitle,
    long_description: item.subtitle,
    domain: item.category,
    cover_url: fallbackSceneCover(item.id),
    duration: item.duration,
    level: item.level,
    formats,
    objectives: [item.subtitle],
    skills: [item.subtitle],
    program: null,
    prerequisites: null,
    audience: [item.participants],
    intra_price: null,
    inter_price: null,
    max_intra_participants: 12,
    badge_name: "Open Badge Byound",
    trainer_id: null,
    trainer_name: item.expert,
    trainer_headline: item.category,
    trainer_photo_url: null,
    is_active: true,
    created_at: null,
    updated_at: null,
  };
  return {
    ...enrichCoursePublic(row),
    companies_count: item.companiesCount,
    price_label: item.startingPrice === "Sur devis" ? "Sur devis" : `À partir de ${item.startingPrice}`,
    price_on_quote: true,
  };
}

export async function resolveBusinessCatalogCourse(
  supabase: SupabaseClient | null,
  item: BusinessTrainingItem,
): Promise<TrainingCoursePublic> {
  const bySlug = await fetchTrainingCourseBySlug(supabase, item.id);
  if (bySlug) return bySlug;

  const courses = await fetchPublicTrainingCourses(supabase, "entreprise");
  const matched = matchBusinessCatalogCourse(item, courses);
  if (matched && "slug" in matched) {
    const asPublic = matched as TrainingCoursePublic;
    if (asPublic.title) return asPublic;
  }

  return businessTrainingToCourse(item);
}
