import type { BusinessTrainingItem } from "@/lib/enterprise/business-training-catalog";

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export type CatalogCoverSource = {
  slug?: string | null;
  title?: string | null;
  cover_url?: string | null;
  media_poster_url?: string | null;
};

export function coverFromCourse(course: CatalogCoverSource): string | null {
  const url = String(course.media_poster_url || course.cover_url || "").trim();
  return url || null;
}

export function matchBusinessCatalogCover(
  item: Pick<BusinessTrainingItem, "id" | "title">,
  courses: CatalogCoverSource[],
): string | null {
  const id = fold(item.id);
  const title = fold(item.title);
  const bySlug = courses.find((course) => fold(String(course.slug ?? "")) === id);
  if (bySlug) return coverFromCourse(bySlug);
  const byTitle = courses.find((course) => fold(String(course.title ?? "")) === title);
  return byTitle ? coverFromCourse(byTitle) : null;
}

export function businessCatalogCoverMap(
  items: Array<Pick<BusinessTrainingItem, "id" | "title">>,
  courses: CatalogCoverSource[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of items) {
    const cover = matchBusinessCatalogCover(item, courses);
    if (cover) map[item.id] = cover;
  }
  return map;
}
