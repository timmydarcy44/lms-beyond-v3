import { NextRequest, NextResponse } from "next/server";
import { generateJSON, generateText } from "@/lib/ai/openai-client";
import { requireExpertWriter } from "@/lib/expert/formation-proposals";
import { stripMarkdownCopy } from "@/lib/expert/plain-copy";
import {
  pedagogyFromAiDraft,
  PROPOSAL_OUTCOME_LEVELS,
  PROPOSAL_PEDAGOGY_METHODS,
  PROPOSAL_SKILL_EVALUATIONS,
} from "@/lib/expert/proposal-pedagogy";
import { clampProposalDays, programIsFilled } from "@/lib/expert/proposal-program";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";
import {
  QUALIOPI_MODALITY_DETAIL_OPTIONS,
  QUALIOPI_PEDAGOGICAL_MODALITIES,
} from "@/lib/training-courses/qualiopi-fiche";

export const dynamic = "force-dynamic";

const KINDS = new Set(["presentation", "content", "tagline", "pedagogy"]);

const PEDAGOGY_SCHEMA = {
  type: "object",
  properties: {
    outcomeLevel: { type: "string", enum: PROPOSAL_OUTCOME_LEVELS.map((item) => item.id) },
    skills: {
      type: "array",
      minItems: 3,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          skill: { type: "string" },
          level: { type: "number" },
          evaluation: { type: "string", enum: [...PROPOSAL_SKILL_EVALUATIONS] },
        },
        required: ["skill", "level", "evaluation"],
      },
    },
    pedagogicalModality: {
      type: "string",
      enum: QUALIOPI_PEDAGOGICAL_MODALITIES.map((item) => item.id),
    },
    pedagogicalModalityDetailId: {
      type: "string",
      enum: QUALIOPI_MODALITY_DETAIL_OPTIONS.map((item) => item.id),
    },
    methods: {
      type: "array",
      minItems: 2,
      maxItems: 5,
      items: { type: "string", enum: [...PROPOSAL_PEDAGOGY_METHODS] },
    },
  },
  required: ["outcomeLevel", "skills", "pedagogicalModality", "pedagogicalModalityDetailId", "methods"],
};

const PROGRAM_SCHEMA = {
  type: "object",
  properties: {
    program: {
      type: "array",
      minItems: 2,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          chapters: {
            type: "array",
            minItems: 2,
            maxItems: 5,
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                subchapters: { type: "array", minItems: 2, maxItems: 6, items: { type: "string" } },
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

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  const gate = await requireExpertWriter();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const body = await request.json().catch(() => null);
  const kind = String(body?.kind ?? "");
  if (!KINDS.has(kind)) return NextResponse.json({ error: "Type de texte inconnu." }, { status: 400 });
  const title = clip(body?.title, 160);
  const presentation = clip(body?.presentation, 4000);
  const objectives = clip(body?.objectives, 2000);
  if (title.length < 3) {
    return NextResponse.json({ error: "Indiquez d'abord le nom de la formation." }, { status: 400 });
  }
  if ((kind === "content" || kind === "tagline" || kind === "pedagogy") && presentation.length < 40) {
    return NextResponse.json({ error: "Décrivez d'abord la formation." }, { status: 400 });
  }

  if (kind === "tagline") {
    const text = await generateText(
      `Titre : ${title}.
Présentation : ${presentation}
Rédige UNE phrase d'accroche (max 140 caractères) pour une fiche formation Byound.
Consignes :
- français, une seule phrase, ce que les équipes sauront faire après la session
- texte brut, aucun markdown, aucun guillemet autour
- ton factuel, sans superlatif
- n'invente aucun chiffre, client, ni pourcentage`,
      { maxTokens: 120 },
    );
    const clean = stripMarkdownCopy(text).replace(/^["«»]+|["«»]+$/g, "").slice(0, 160);
    if (clean.length < 12) return NextResponse.json({ error: "Byound AI n'a pas répondu." }, { status: 502 });
    return NextResponse.json({ text: clean });
  }

  if (kind === "pedagogy") {
    const audiences = Array.isArray(body?.audiences)
      ? body.audiences.map((item: unknown) => clip(item, 80)).filter(Boolean).join(", ")
      : "";
    const formats = Array.isArray(body?.formats)
      ? body.formats.map((item: unknown) => clip(item, 80)).filter(Boolean).join(", ")
      : "";
    const result = await generateJSON(
      `Titre : ${title}
Présentation : ${presentation}
Objectifs : ${objectives || "non précisés"}
Publics : ${audiences || "non précisés"}
Formats : ${formats || "non précisés"}
Durée : ${clampProposalDays(body?.days)} journée(s)

Remplis le bloc pédagogique Qualiopi d'une proposition expert Byound.
- outcomeLevel : niveau visé EN FIN de formation (pas le niveau d'entrée)
- skills : 3 à 6 compétences concrètes, niveau 1-5 cohérent avec outcomeLevel, evaluation parmi la liste
- pedagogicalModality : aligne-toi sur les formats (présentiel si en entreprise / Caen, distanciel_synchrone si visio, elearning_asynchrone si e-learning, mixte si plusieurs)
- pedagogicalModalityDetailId : option Qualiopi cohérente (évite elearning_3h sauf e-learning court)
- methods : 2 à 4 méthodes parmi la liste, cohérentes avec la modalité
Aucun chiffre inventé, aucun client nommé, pas de reconnaissance / Open Badge.`,
      PEDAGOGY_SCHEMA,
      "Tu es architecte pédagogique Byound. Réponds uniquement en JSON français. Utilise uniquement les enums fournis.",
    );
    const recognition = body?.recognition === "badge_request" ? "badge_request" : "attestation";
    const pedagogy = pedagogyFromAiDraft(result, recognition);
    if (!pedagogy) {
      return NextResponse.json({ error: "Byound AI n’a pas structuré le bloc pédagogique. Réessayez." }, { status: 422 });
    }
    return NextResponse.json({ pedagogy });
  }

  if (kind === "presentation") {
    const text = await generateText(
      `Titre : ${title}.
Rédige la présentation d'une formation professionnelle Byound.
Consignes :
- français, deux paragraphes courts
- texte brut uniquement : aucun markdown, aucun **, aucun titre du type « Présentation de la formation »
- paragraphe 1 : public et ce que les participants sauront faire
- paragraphe 2 : déroulé concret (cas, outils, livrable)
- ton factuel, sans superlatif (pas extraordinaire, sensationnel, révolutionnaire, unique, incontournable)
- n'invente aucun chiffre, client, ni pourcentage`,
      { maxTokens: 500 },
    );
    const clean = stripMarkdownCopy(text);
    if (clean.length < 40) return NextResponse.json({ error: "Byound AI n'a pas répondu." }, { status: 502 });
    return NextResponse.json({ text: clean });
  }

  const audiences = Array.isArray(body?.audiences)
    ? body.audiences.map((item: unknown) => clip(item, 80)).filter(Boolean).join(", ")
    : "";
  const result = await generateJSON(
    `Titre : ${title}
Présentation : ${presentation}
Objectifs : ${objectives || "non précisés"}
Publics : ${audiences || "non précisés"}

Génère un programme pédagogique Byound (formation inter-entreprises) :
SECTION (titre + objectif) → CHAPITRES → SOUS-CHAPITRES (titres d’activités).
2 à 8 sections, calées sur ${clampProposalDays(body?.days)} journée(s) (Byound préconise 2 jours). Titres concrets, progressifs, opérationnels.
Pas de contenu LMS, pas de slides, aucun chiffre inventé, aucun client nommé.
Retourne { "program": [ ... ] }.`,
    PROGRAM_SCHEMA,
    "Tu es architecte pédagogique Byound. Réponds uniquement en JSON français. program = sections → chapitres → sous-chapitres (tableau de titres).",
  );
  if (!result) return NextResponse.json({ error: "Byound AI n'a pas répondu." }, { status: 502 });
  const program = normalizeAiProgramStructure(result.program ?? result.program_structure);
  if (!programIsFilled(program)) {
    return NextResponse.json({ error: "Byound AI n’a pas structuré le programme. Réessayez." }, { status: 422 });
  }
  return NextResponse.json({ program });
}
