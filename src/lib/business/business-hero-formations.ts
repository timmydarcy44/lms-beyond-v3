import { getModuleById, getTrainingDomain } from "@/lib/edge-site/training-catalog";
import { FORMATION_SCENE_PHOTOS } from "@/lib/edge-site/training-formation-card";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";
import { catalogModuleToCourseRow, enrichCoursePublic } from "@/lib/training-courses/catalog-fallback";
import { TRAINING_FORMATION_BASE_PATH } from "@/lib/training-courses/types";

export type BusinessHeroThematic = "ia" | "management" | "vente" | "diagnostic";

export type BusinessHeroFormation = {
  id: string;
  slug: string;
  title: string;
  thematique: BusinessHeroThematic;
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

const THEME_META: Record<
  BusinessHeroThematic,
  { badge: string; color: string; gradient: string; rank: number }
> = {
  ia: {
    badge: "Formation · IA",
    color: "#C9C2FF",
    gradient: "linear-gradient(160deg,#3B2A8A 0%,#1A1038 100%)",
    rank: 0,
  },
  management: {
    badge: "Management",
    color: "#8EE0B0",
    gradient: "linear-gradient(160deg,#145C3A 0%,#072418 100%)",
    rank: 1,
  },
  vente: {
    badge: "Vente",
    color: "#F2B3C7",
    gradient: "linear-gradient(160deg,#6A2140 0%,#240812 100%)",
    rank: 2,
  },
  diagnostic: {
    badge: "Diagnostic",
    color: "#8DB8FF",
    gradient: "linear-gradient(160deg,#12305C 0%,#071428 100%)",
    rank: 3,
  },
};

/** Ordre : IA d’abord, puis management, puis le reste. Max 6. */
const PREFERRED_HERO_IDS = ["ia-04", "ia-01", "ia-05", "lead-04", "lead-06", "comport-06"] as const;

const HERO_OVERLAY: Record<
  string,
  {
    thematique: BusinessHeroThematic;
    accroche: string;
    ordre: number;
    afficher: boolean;
    videoUrl?: string | null;
    posterUrl?: string | null;
  }
> = {
  "ia-04": {
    thematique: "ia",
    accroche: "Faire travailler vos équipes avec l’IA, sur leurs vrais dossiers.",
    ordre: 10,
    afficher: true,
  },
  "ia-01": {
    thematique: "ia",
    accroche: "Poser un langage commun avant de déployer des outils.",
    ordre: 20,
    afficher: true,
  },
  "ia-05": {
    thematique: "ia",
    accroche: "Repérer les tâches répétitives et concevoir des workflows utiles.",
    ordre: 30,
    afficher: true,
  },
  "lead-04": {
    thematique: "management",
    accroche: "Adapter le management aux profils, sans recette unique.",
    ordre: 40,
    afficher: true,
  },
  "lead-06": {
    thematique: "management",
    accroche: "Embarquer les équipes quand l’organisation change.",
    ordre: 50,
    afficher: true,
  },
  "comport-06": {
    thematique: "management",
    accroche: "Lire les différences de style pour prévenir les tensions.",
    ordre: 60,
    afficher: true,
  },
};

function inferThematic(course: TrainingCoursePublic): BusinessHeroThematic {
  const explicit = String(course.thematique ?? "").toLowerCase();
  if (explicit === "ia" || explicit === "management" || explicit === "vente" || explicit === "diagnostic") {
    return explicit;
  }
  const domain = `${course.domain ?? ""} ${course.slug} ${course.id}`.toLowerCase();
  if (domain.includes("intelligence-artificielle") || domain.startsWith("ia-") || domain.includes("automatisation")) {
    return "ia";
  }
  if (domain.includes("leadership") || domain.startsWith("lead-") || domain.includes("management")) {
    return "management";
  }
  if (domain.includes("vente") || domain.includes("nego") || domain.includes("prospection")) {
    return "vente";
  }
  return "management";
}

function opcoConfirmed(course: TrainingCoursePublic) {
  return /opco/i.test(course.financing_modalities ?? "");
}

function intraInterConfirmed(course: TrainingCoursePublic) {
  const formats = (course.formats ?? []).join(" ").toLowerCase();
  const hasIntra = course.intra_price != null || /intra/.test(formats);
  const hasInter = course.inter_price != null || /inter/.test(formats);
  const hasDistance = /distanciel|distance|blended|hybride/.test(formats);
  if ((hasIntra || hasInter) && hasDistance) return "Intra ou inter · à distance";
  if (hasIntra && hasInter) return "Intra ou inter";
  if (hasIntra) return "Intra";
  if (hasInter) return "Inter";
  return null;
}

function footnoteFor(course: TrainingCoursePublic) {
  const modality = intraInterConfirmed(course);
  const opco = opcoConfirmed(course);
  if (modality && opco) return `${modality} · finançable OPCO`;
  if (opco) return "Finançable OPCO";
  return modality;
}

function posterFor(course: TrainingCoursePublic, overlayPoster?: string | null) {
  return overlayPoster || course.media_poster_url || course.cover_url || FORMATION_SCENE_PHOTOS[0];
}

function toHero(course: TrainingCoursePublic, ordre: number): BusinessHeroFormation {
  const overlay = HERO_OVERLAY[course.slug] ?? HERO_OVERLAY[course.id];
  const thematique = overlay?.thematique ?? inferThematic(course);
  const meta = THEME_META[thematique];
  const accroche = course.accroche_courte || overlay?.accroche || course.short_description || course.title;
  const slug = course.slug || course.id;
  return {
    id: course.id,
    slug,
    title: course.title,
    thematique,
    badge: meta.badge,
    color: meta.color,
    accroche,
    href: `${TRAINING_FORMATION_BASE_PATH}/${slug}`,
    gradient: meta.gradient,
    posterUrl: posterFor(course, overlay?.posterUrl),
    videoUrl: course.media_video_url || overlay?.videoUrl || null,
    footnote: footnoteFor(course),
    liveLabel: `${course.title}, ${meta.badge}`,
    ordre: course.ordre_hero ?? overlay?.ordre ?? ordre,
  };
}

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
    thematique: HERO_OVERLAY[mod.id]?.thematique,
    accroche_courte: HERO_OVERLAY[mod.id]?.accroche ?? null,
    media_video_url: null,
    media_poster_url: null,
    ordre_hero: HERO_OVERLAY[mod.id]?.ordre ?? null,
    afficher_dans_hero_business: true,
  });
}

export function selectBusinessHeroFormations(courses: TrainingCoursePublic[]): BusinessHeroFormation[] {
  const catalog = indexCourses(courses);
  const picked: TrainingCoursePublic[] = [];
  const seen = new Set<string>();

  const flagged = courses
    .filter((course) => course.afficher_dans_hero_business === true)
    .sort((a, b) => (a.ordre_hero ?? 999) - (b.ordre_hero ?? 999));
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

  const rankedRest = [...courses]
    .filter((course) => !seen.has(course.id))
    .map((course) => ({ course, theme: inferThematic(course) }))
    .sort((a, b) => THEME_META[a.theme].rank - THEME_META[b.theme].rank);

  for (const item of rankedRest) {
    if (picked.length >= 6) break;
    seen.add(item.course.id);
    picked.push(item.course);
  }

  return picked.slice(0, 6).map((course, index) => toHero(course, (index + 1) * 10));
}

export const BUSINESS_HERO_PREFERRED_IDS = PREFERRED_HERO_IDS;
