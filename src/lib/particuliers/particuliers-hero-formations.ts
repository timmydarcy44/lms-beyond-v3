import { getModuleById, getTrainingDomain } from "@/lib/edge-site/training-catalog";
import { FORMATION_SCENE_PHOTOS } from "@/lib/edge-site/training-formation-card";
import {
  formatFootnote,
  formatHeroBadge,
  inferParticulierFormat,
  type ParticulierFormat,
} from "@/lib/particuliers/catalog-format";
import { catalogModuleToCourseRow, enrichCoursePublic } from "@/lib/training-courses/catalog-fallback";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";
import { TRAINING_FORMATION_BASE_PATH } from "@/lib/training-courses/types";

export type ParticuliersHeroFormation = {
  id: string;
  slug: string;
  title: string;
  format: ParticulierFormat;
  badge: string;
  color: string;
  accroche: string;
  href: string;
  gradient: string;
  posterUrl: string | null;
  videoUrl: string | null;
  footnote: string | null;
  liveLabel: string;
  ordre: number;
};

const FORMAT_META: Record<ParticulierFormat, { color: string; gradient: string }> = {
  court: {
    color: "#8DB8FF",
    gradient: "linear-gradient(160deg,#12305C 0%,#071428 100%)",
  },
  intensif: {
    color: "#8EE0B0",
    gradient: "linear-gradient(160deg,#145C3A 0%,#072418 100%)",
  },
};

/** Mélange court / intensif — IDs catalogue connus, uniquement s’ils existent. */
const PREFERRED_HERO_IDS = ["ia-01", "ia-04", "lead-04", "comport-06", "ia-05", "lead-06"] as const;

function indexCourses(courses: TrainingCoursePublic[]) {
  const byKey = new Map<string, TrainingCoursePublic>();
  for (const course of courses) {
    byKey.set(course.id.toLowerCase(), course);
    byKey.set(course.slug.toLowerCase(), course);
  }
  return byKey;
}

function ensureCourse(id: string, catalog: Map<string, TrainingCoursePublic>): TrainingCoursePublic | null {
  const found = catalog.get(id.toLowerCase());
  if (found) return found;
  const mod = getModuleById(id);
  if (!mod) return null;
  return enrichCoursePublic({
    ...catalogModuleToCourseRow(mod.id),
    domain: getTrainingDomain(mod.domainId)?.title ?? mod.domainId,
  });
}

function posterFor(course: TrainingCoursePublic) {
  return course.media_poster_url || course.cover_url || FORMATION_SCENE_PHOTOS[0];
}

function toHero(course: TrainingCoursePublic, ordre: number): ParticuliersHeroFormation {
  const format = inferParticulierFormat(course);
  const meta = FORMAT_META[format];
  const slug = course.slug || course.id;
  const accroche = course.accroche_courte || course.short_description || course.title;
  return {
    id: course.id,
    slug,
    title: course.title,
    format,
    badge: formatHeroBadge(course),
    color: meta.color,
    accroche,
    href: `${TRAINING_FORMATION_BASE_PATH}/${slug}`,
    gradient: meta.gradient,
    posterUrl: posterFor(course),
    videoUrl: course.media_video_url || null,
    footnote: formatFootnote(course),
    liveLabel: `${course.title}, ${formatHeroBadge(course)}`,
    ordre: course.ordre_hero_particuliers ?? ordre,
  };
}

function mixFormats(picked: TrainingCoursePublic[]): TrainingCoursePublic[] {
  const courts = picked.filter((c) => inferParticulierFormat(c) === "court");
  const intensifs = picked.filter((c) => inferParticulierFormat(c) === "intensif");
  const mixed: TrainingCoursePublic[] = [];
  const max = Math.max(courts.length, intensifs.length);
  for (let i = 0; i < max; i += 1) {
    if (courts[i]) mixed.push(courts[i]);
    if (intensifs[i]) mixed.push(intensifs[i]);
  }
  return mixed;
}

export function selectParticuliersHeroFormations(courses: TrainingCoursePublic[]): ParticuliersHeroFormation[] {
  const catalog = indexCourses(courses);
  const picked: TrainingCoursePublic[] = [];
  const seen = new Set<string>();

  const flagged = courses
    .filter((course) => course.afficher_dans_hero_particuliers === true)
    .sort((a, b) => (a.ordre_hero_particuliers ?? 999) - (b.ordre_hero_particuliers ?? 999));
  for (const course of flagged) {
    if (seen.has(course.id)) continue;
    seen.add(course.id);
    picked.push(course);
  }

  for (const id of PREFERRED_HERO_IDS) {
    if (picked.length >= 6) break;
    const course = ensureCourse(id, catalog);
    if (!course || seen.has(course.id)) continue;
    seen.add(course.id);
    picked.push(course);
  }

  for (const course of courses) {
    if (picked.length >= 6) break;
    if (seen.has(course.id)) continue;
    seen.add(course.id);
    picked.push(course);
  }

  return mixFormats(picked)
    .slice(0, 6)
    .map((course, index) => toHero(course, (index + 1) * 10));
}

export function selectMisesEnAvant(courses: TrainingCoursePublic[]): TrainingCoursePublic[] {
  const flagged = courses.filter((course) => course.mise_en_avant === true);
  const source = flagged.length ? flagged : courses;
  return source.slice(0, 4);
}

export const PARTICULIERS_HERO_PREFERRED_IDS = PREFERRED_HERO_IDS;
