import { generateJSON } from "@/lib/ai/openai-client";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import {
  formatOrgContextForPrompt,
  type SurMesureOrgContext,
} from "@/lib/training-courses/surmesure-org-context";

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
    objectives: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 10 },
    audience: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 6 },
    skills: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 12 },
    formats: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 4 },
    intra_price: { type: "number" },
    inter_price: { type: "number" },
    program: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          chapters: {
            type: "array",
            minItems: 1,
            maxItems: 6,
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                subchapters: { type: "array", minItems: 1, maxItems: 8, items: { type: "string" } },
              },
              required: ["title", "subchapters"],
            },
          },
        },
        required: ["title", "chapters"],
      },
    },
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

export async function generateSurMesureAutofill(params: {
  prompt: string;
  org: SurMesureOrgContext;
  includePrices?: boolean;
}): Promise<SurMesureAutofillDraft | null> {
  const includePrices = params.includePrices !== false;
  const systemPrompt =
    "Tu es ingénieur pédagogique Qualiopi pour Byound Business (France). " +
    "À partir d'un brief client ET du contexte entreprise (SIRET, secteur, NAF), " +
    "propose une fiche formation Sur-mesure complète, ancrée dans le métier. " +
    "Réponds UNIQUEMENT en JSON valide, en français. " +
    "objectifs = objectifs pédagogiques mesurables (verbes d'action). " +
    "prerequisites = prérequis concrets. skills = compétences visées. audience = publics cibles. " +
    "program = nomenclature pédagogique Byound : SECTION (titre + objectif) → CHAPITRES → SOUS-CHAPITRES (titres d’activités). " +
    "formats inclut souvent « Sur mesure ». " +
    (includePrices
      ? "Prix en euros HT (intra = forfait groupe, inter = /participant). "
      : "N'invente aucun tarif : intra_price et inter_price restent null. ") +
    "specific_needs = adaptations éventuelles ou chaîne vide. " +
    "Aucun superlatif. N'invente aucun client nommé ni pourcentage.";

  const userPrompt = `Contexte entreprise :
${formatOrgContextForPrompt(params.org)}

Brief pour une formation Sur-mesure Byound :

${params.prompt}

Remplis la fiche Qualiopi (titre, description, durée, niveau, domaine, prérequis, besoins spécifiques, objectifs, public, compétences, formats, programme${includePrices ? ", prix" : ""}).`;

  const result = await generateJSON(userPrompt, SCHEMA, systemPrompt);
  if (!result) return null;

  const asList = (raw: unknown) =>
    Array.isArray(raw) ? raw.map(String).map((s) => s.trim()).filter(Boolean) : [];

  return {
    title: String(result.title ?? "").trim(),
    short_description: String(result.short_description ?? "").trim(),
    duration: String(result.duration ?? "2 jours").trim(),
    level: String(result.level ?? "Intermédiaire").trim(),
    domain: String(result.domain ?? "").trim(),
    prerequisites: asList(result.prerequisites),
    specific_needs: String(result.specific_needs ?? "").trim(),
    objectives: asList(result.objectives),
    audience: asList(result.audience),
    skills: asList(result.skills),
    formats: asList(result.formats).length ? asList(result.formats) : ["Sur mesure"],
    intra_price:
      includePrices && result.intra_price != null && Number.isFinite(Number(result.intra_price))
        ? Number(result.intra_price)
        : null,
    inter_price:
      includePrices && result.inter_price != null && Number.isFinite(Number(result.inter_price))
        ? Number(result.inter_price)
        : null,
    program: normalizeAiProgramStructure(result.program).slice(0, 8),
  };
}
