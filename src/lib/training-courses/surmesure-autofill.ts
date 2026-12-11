import { generateJSON } from "@/lib/ai/openai-client";
import { sentenceCaseLines, sentenceCaseTitle } from "@/lib/copy/sentence-case";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import {
  formatSectorPackForPrompt,
  resolveSectorPack,
} from "@/lib/training-courses/sector-plays";
import {
  formatOrgContextForPrompt,
  type SurMesureOrgContext,
} from "@/lib/training-courses/surmesure-org-context";

function sentenceCaseProgram(sections: TrainingProgramSection[]): TrainingProgramSection[] {
  return sections.map((section) => ({
    ...section,
    title: sentenceCaseTitle(section.title),
    description: section.description ? sentenceCaseTitle(section.description) : section.description,
    chapters: section.chapters.map((chapter) => ({
      ...chapter,
      title: sentenceCaseTitle(chapter.title),
      subchapters: chapter.subchapters.map((sub) => ({
        ...sub,
        title: sentenceCaseTitle(sub.title),
      })),
    })),
  }));
}

function countProgram(sections: TrainingProgramSection[]) {
  const chapters = sections.reduce((n, s) => n + s.chapters.length, 0);
  const subchapters = sections.reduce(
    (n, s) => n + s.chapters.reduce((m, c) => m + c.subchapters.length, 0),
    0,
  );
  return { sections: sections.length, chapters, subchapters };
}

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    short_description: { type: "string" },
    duration: { type: "string" },
    level: { type: "string" },
    domain: { type: "string" },
    prerequisites: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 8 },
    specific_needs: { type: "string" },
    objectives: { type: "array", items: { type: "string" }, minItems: 6, maxItems: 10 },
    audience: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 6 },
    skills: { type: "array", items: { type: "string" }, minItems: 6, maxItems: 12 },
    formats: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 4 },
    intra_price: { type: "number" },
    inter_price: { type: "number" },
  },
  required: [
    "title",
    "short_description",
    "duration",
    "level",
    "domain",
    "prerequisites",
    "objectives",
    "audience",
    "skills",
    "formats",
  ],
};

export type SurMesureAutofillDraft = {
  title: string;
  short_description: string;
  duration: string;
  level: string;
  domain: string;
  prerequisites: string[];
  specific_needs: string;
  objectives: string[];
  audience: string[];
  skills: string[];
  formats: string[];
  intra_price: number | null;
  inter_price: number | null;
  program: TrainingProgramSection[];
};

const PROGRAM_SCHEMA = {
  type: "object",
  properties: {
    program: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          chapters: {
            type: "array",
            minItems: 3,
            maxItems: 5,
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                subchapters: { type: "array", minItems: 4, maxItems: 7, items: { type: "string" } },
              },
              required: ["title", "subchapters"],
            },
          },
        },
        required: ["title", "description", "chapters"],
      },
    },
  },
  required: ["program"],
};

function programIsDense(sections: TrainingProgramSection[]) {
  if (sections.length < 4) return false;
  return sections.every(
    (section) =>
      section.chapters.length >= 3 &&
      section.chapters.every((chapter) => chapter.subchapters.length >= 4),
  );
}

async function generateDenseProgram(params: {
  prompt: string;
  org: SurMesureOrgContext;
  title: string;
  duration: string;
  objectives: string[];
  audience: string[];
}): Promise<TrainingProgramSection[]> {
  const context = `${formatOrgContextForPrompt(params.org)}\n${formatSectorPackForPrompt(resolveSectorPack(params.org))}`;
  const systemPrompt =
    "Tu es architecte pédagogique senior Byound (Qualiopi). " +
    "Tu conçois un programme OPERATOIRE, dense, ancré dans le métier réel de l'entreprise. " +
    "Nomenclature OBLIGATOIRE : SECTION → CHAPITRES → SOUS-CHAPITRES. " +
    "Interdit : programme squelette (2 chapitres, 2 sous-chapitres). " +
    "Minimum : 4 sections, 3 chapitres par section, 4 sous-chapitres par chapitre. " +
    "Chaque sous-chapitre est une ACTIVITÉ (cas, atelier, exercice, mise en situation, livrable), 8 à 16 mots, " +
    "jamais un mot isolé. Titres concrets, progressifs, utilisables en salle. " +
    "TITRES EN PHRASE : une majuscule en tête seulement (« Le business sportif », jamais « Le Business Sportif »). " +
    "Aucun superlatif, aucun chiffre inventé, aucun client nommé hors le contexte fourni. JSON uniquement.";

  const userPrompt = `Entreprise :
${context}

Brief :
${params.prompt}

Titre : ${params.title || "à préciser"}
Durée : ${params.duration || "2 jours"}
Objectifs : ${params.objectives.join(" ; ") || "à préciser"}
Public : ${params.audience.join(" ; ") || "à préciser"}

Génère program[] :
- 4 à 6 sections (une progression pédagogique complète, pas un sommaire)
- 3 à 5 chapitres par section
- 4 à 7 sous-chapitres par chapitre (activités)
- description de section = objectif pédagogique mesurable
Ancre chaque activité dans le secteur / les métiers de l'entreprise.`;

  const first = await generateJSON(userPrompt, PROGRAM_SCHEMA, systemPrompt);
  let program = normalizeAiProgramStructure(first?.program).slice(0, 6);
  if (programIsDense(program)) return program;

  const retry = await generateJSON(
    `${userPrompt}

Le précédent rendu était trop léger (${countProgram(program).sections} sections, ${countProgram(program).chapters} chapitres, ${countProgram(program).subchapters} sous-chapitres).
Recommence : AU MOINS 4 sections × 3 chapitres × 4 sous-chapitres. Aucune section à 2 chapitres.`,
    PROGRAM_SCHEMA,
    systemPrompt,
  );
  program = normalizeAiProgramStructure(retry?.program).slice(0, 6);
  return program;
}

export async function generateSurMesureAutofill(params: {
  prompt: string;
  org: SurMesureOrgContext;
  includePrices?: boolean;
}): Promise<SurMesureAutofillDraft | null> {
  const includePrices = params.includePrices !== false;
  const systemPrompt =
    "Tu es ingénieur pédagogique Qualiopi pour Byound Business (France). " +
    "À partir d'un brief client ET du contexte entreprise (SIRET, secteur, NAF), " +
    "propose une fiche formation Sur-mesure complète, ancrée dans les problématiques RÉELLES du secteur (NAF). " +
    "Réponds UNIQUEMENT en JSON valide, en français. " +
    "TITRES EN PHRASE : majuscule uniquement en début de titre (« Gérer les situations tendues avec les locataires », " +
    "jamais « Le Business Sportif » ni Title Case anglais). " +
    "objectifs = objectifs pédagogiques mesurables (verbes d'action), 6 à 10. " +
    "prerequisites = prérequis concrets. skills = compétences visées, 6 à 12. audience = publics cibles. " +
    "formats inclut souvent « Sur mesure ». " +
    (includePrices
      ? "Prix en euros HT (intra = forfait groupe, inter = /participant). "
      : "N'invente aucun tarif : intra_price et inter_price restent null. ") +
    "specific_needs = adaptations éventuelles ou chaîne vide. " +
    "Aucun superlatif. N'invente aucun client nommé ni pourcentage.";

  const userPrompt = `Contexte entreprise :
${formatOrgContextForPrompt(params.org)}

${formatSectorPackForPrompt(resolveSectorPack(params.org))}

Brief pour une formation Sur-mesure Byound :

${params.prompt}

Remplis la fiche Qualiopi (titre, description, durée, niveau, domaine, prérequis, besoins spécifiques, objectifs, public, compétences, formats${includePrices ? ", prix" : ""}).`;

  const result = await generateJSON(userPrompt, SCHEMA, systemPrompt);
  if (!result) return null;

  const asList = (raw: unknown) =>
    Array.isArray(raw) ? raw.map(String).map((s) => s.trim()).filter(Boolean) : [];

  const title = sentenceCaseTitle(String(result.title ?? "").trim());
  const duration = String(result.duration ?? "2 jours").trim();
  const objectives = sentenceCaseLines(asList(result.objectives));
  const audience = sentenceCaseLines(asList(result.audience));
  const program = sentenceCaseProgram(
    await generateDenseProgram({
      prompt: params.prompt,
      org: params.org,
      title,
      duration,
      objectives,
      audience,
    }),
  );

  return {
    title,
    short_description: String(result.short_description ?? "").trim(),
    duration,
    level: String(result.level ?? "Intermédiaire").trim(),
    domain: sentenceCaseTitle(String(result.domain ?? "").trim()),
    prerequisites: asList(result.prerequisites),
    specific_needs: String(result.specific_needs ?? "").trim(),
    objectives,
    audience,
    skills: sentenceCaseLines(asList(result.skills)),
    formats: asList(result.formats).length ? asList(result.formats) : ["Sur mesure"],
    intra_price:
      includePrices && result.intra_price != null && Number.isFinite(Number(result.intra_price))
        ? Number(result.intra_price)
        : null,
    inter_price:
      includePrices && result.inter_price != null && Number.isFinite(Number(result.inter_price))
        ? Number(result.inter_price)
        : null,
    program,
  };
}
