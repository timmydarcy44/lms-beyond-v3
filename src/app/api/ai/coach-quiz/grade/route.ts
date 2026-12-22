import { NextResponse } from "next/server";
import { z } from "zod";
import { generateJSON } from "@/lib/ai/openai-client";
import { getServerClient } from "@/lib/supabase/server";
import { CoachOpenGradeSchema } from "@/lib/lms/studio-coach";

const BodySchema = z.object({
  question: z.string().min(4).max(800),
  expectedPoints: z.array(z.string().min(2)).min(1).max(6),
  answer: z.string().max(4000),
  sourceRef: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Réponse illisible." }, { status: 400 });

  const answer = parsed.data.answer.trim();
  if (!answer) {
    return NextResponse.json({
      offTopic: true,
      covered: [],
      missing: parsed.data.expectedPoints,
      verdict: "review",
      relance: "Écris quelques mots avec tes propres termes, même une ébauche. Je ne note pas : on avance ensemble.",
    });
  }

  const result = await generateJSON(
    [
      `Question : ${parsed.data.question}`,
      `Points attendus :\n- ${parsed.data.expectedPoints.join("\n- ")}`,
      `Réponse de l'apprenant :\n${answer}`,
      "Compare sans note ni pourcentage. offTopic=true si hors sujet ou vide de sens : relance gentille, covered vide, verdict review, sans pénaliser.",
      "Sinon covered = points vraiment présents, missing = points absents ou flous.",
      "verdict mastered si presque tous les points, partial si au moins un point solide, review sinon.",
      "JSON { covered: string[], missing: string[], verdict: 'mastered'|'partial'|'review', offTopic: boolean, relance?: string }",
    ].join("\n\n"),
    undefined,
    "Coach bienveillant, tutoiement, JSON uniquement. Pas de note sur 20.",
  );

  const grade = CoachOpenGradeSchema.safeParse(result);
  if (!grade.success) {
    return NextResponse.json({
      covered: [],
      missing: parsed.data.expectedPoints,
      verdict: "partial",
      offTopic: false,
    });
  }
  return NextResponse.json(grade.data);
}
