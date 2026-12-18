import type { BusinessTrainingItem } from "@/lib/enterprise/business-training-catalog";
import { FORMATION_SCENE_PHOTOS } from "@/lib/edge-site/training-formation-card";

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function fallbackSceneCover(id: string): string {
  return FORMATION_SCENE_PHOTOS[hashSeed(id) % FORMATION_SCENE_PHOTOS.length];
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

function titleScore(itemTitle: string, courseTitle: string): number {
  const left = fold(itemTitle).split("-").filter((part) => part.length > 3);
  const right = fold(courseTitle);
  if (!left.length || !right) return 0;
  const hits = left.filter((part) => right.includes(part)).length;
  return hits / left.length;
}

export function matchBusinessCatalogCourse<T extends CatalogCoverSource>(
  item: Pick<BusinessTrainingItem, "id" | "title">,
  courses: T[],
): T | null {
  const id = fold(item.id);
  const title = fold(item.title);
  const bySlug = courses.find((course) => fold(String(course.slug ?? "")) === id);
  if (bySlug) return bySlug;
  const byTitle = courses.find((course) => fold(String(course.title ?? "")) === title);
  if (byTitle) return byTitle;
  let best: { score: number; course: T } | null = null;
  for (const course of courses) {
    const score = titleScore(item.title, String(course.title ?? ""));
    if (score >= 0.55 && (!best || score > best.score)) best = { score, course };
  }
  return best?.course ?? null;
}

export function matchBusinessCatalogCover(
  item: Pick<BusinessTrainingItem, "id" | "title">,
  courses: CatalogCoverSource[],
): string | null {
  const matched = matchBusinessCatalogCourse(item, courses);
  if (matched) {
    const cover = coverFromCourse(matched);
    if (cover) return cover;
  }
  let best: { score: number; cover: string } | null = null;
  for (const course of courses) {
    const cover = coverFromCourse(course);
    if (!cover) continue;
    const score = titleScore(item.title, String(course.title ?? ""));
    if (score >= 0.45 && (!best || score > best.score)) best = { score, cover };
  }
  return best?.cover ?? null;
}

export function businessCatalogCoverMap(
  items: Array<Pick<BusinessTrainingItem, "id" | "title">>,
  courses: CatalogCoverSource[] = [],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of items) {
    map[item.id] = matchBusinessCatalogCover(item, courses) ?? fallbackSceneCover(item.id);
  }
  return map;
}
