import { NextRequest, NextResponse } from "next/server";
import { generateJSON, generateText } from "@/lib/ai/openai-client";
import { requireExpertWriter } from "@/lib/expert/formation-proposals";
import { stripMarkdownCopy } from "@/lib/expert/plain-copy";
import { clampProposalDays, programIsFilled } from "@/lib/expert/proposal-program";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";

export const dynamic = "force-dynamic";

const KINDS = new Set(["presentation", "content"]);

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
  if (kind === "content" && presentation.length < 40) {
    return NextResponse.json({ error: "Décrivez d'abord la formation." }, { status: 400 });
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
