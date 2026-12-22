import { NextResponse } from "next/server";
import { z } from "zod";
import { generateJSON } from "@/lib/ai/openai-client";
import { getServerClient } from "@/lib/supabase/server";
import {
  CoachQuizQuestionSchema,
  CoachQuizSchema,
  arrangeCoachQuiz,
  quizMixCounts,
  type CoachQuizQuestion,
} from "@/lib/lms/studio-coach";

const BodySchema = z.object({
  courseTitle: z.string().min(1).max(180),
  material: z.string().min(20).max(16000),
  count: z.union([z.literal(3), z.literal(5), z.literal(10)]).default(5),
  scope: z.enum(["chapter", "read", "course"]).default("chapter"),
  neuro: z.boolean().optional(),
});

function coerceQuestions(raw: unknown): CoachQuizQuestion[] {
  const parsed = CoachQuizSchema.safeParse(raw);
  if (parsed.success) return parsed.data.questions;
  const list = Array.isArray((raw as { questions?: unknown })?.questions)
    ? (raw as { questions: unknown[] }).questions
    : Array.isArray(raw)
      ? raw
      : [];
  const out: CoachQuizQuestion[] = [];
  for (const item of list) {
    const row = CoachQuizQuestionSchema.safeParse(item);
    if (row.success && (row.data.type === "open" || row.data.correctIndex < row.data.options.length)) {
      out.push(row.data);
    }
  }
  return out;
}

export async function POST(request: Request) {
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Périmètre de quiz incomplet." }, { status: 400 });
  }
  const { courseTitle, material, count, neuro } = parsed.data;
  const mix = quizMixCounts(count);

  const result = await generateJSON(
    [
      `Formation : ${courseTitle}`,
      "Contenu du périmètre (UNIQUEMENT cette matière) :",
      material,
      `Génère exactement ${mix.closed} questions FERMÉES (QCM 3 ou 4 options) et ${mix.open} questions OUVERTES.`,
      "Chaque question cite sourceRef = le titre « Chapitre n · … » du passage utilisé. N'invente rien hors contenu.",
      "QCM : une seule bonne réponse, distracteurs plausibles tirés du cours, explanation courte.",
      "Ouvertes : expectedPoints 2 à 4 idées-clés, modelAnswer 4-8 phrases.",
      neuro
        ? "Mode neuro : questions ouvertes en phrases courtes, vocabulaire simple."
        : "",
      "JSON : { questions: [ { type:'closed', question, options, correctIndex, explanation, sourceRef } | { type:'open', question, expectedPoints, modelAnswer, sourceRef } ] }",
    ]
      .filter(Boolean)
      .join("\n\n"),
    undefined,
    "Tu es le coach de révision. Tutoiement. JSON uniquement, sans markdown.",
  );

  const arranged = arrangeCoachQuiz(coerceQuestions(result), count);
  const valid = CoachQuizSchema.safeParse({ questions: arranged });
  if (!valid.success || valid.data.questions.length < Math.min(3, count)) {
    return NextResponse.json({ error: "Le quiz n'a pas pu être généré." }, { status: 503 });
  }
  return NextResponse.json({ questions: valid.data.questions, scope: parsed.data.scope, count });
}
