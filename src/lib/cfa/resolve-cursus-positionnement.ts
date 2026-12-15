import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import { normalizeAssessmentQuestions } from "@/lib/formation-assessments/normalize-questions";

const STAFF_CURSUS = "_staff_curriculum_id";

export async function resolveCursusPositionnement(
  db: SupabaseClient,
  application: { cerfa_data?: Record<string, unknown> | null },
): Promise<
  | { ok: true; curriculumId: string; curriculumName: string; title: string; questions: AssessmentQuestion[] }
  | { ok: false; error: string }
> {
  const curriculumId = String(
    (application.cerfa_data as Record<string, unknown> | null | undefined)?.[STAFF_CURSUS] ?? "",
  ).trim();
  if (!curriculumId) {
    return { ok: false, error: "Rattachez d’abord un cursus sur la fiche, puis créez le test dans Cursus." };
  }
  const found = await db
    .from("school_curricula")
    .select("id, name, code, positionnement_title, positionnement_questions")
    .eq("id", curriculumId)
    .maybeSingle();
  if (found.error && /positionnement_questions|schema cache|does not exist/i.test(found.error.message)) {
    return { ok: false, error: "Migration cursus positionnement non appliquée." };
  }
  if (!found.data) return { ok: false, error: "Cursus introuvable." };
  const questions = normalizeAssessmentQuestions(
    (found.data as { positionnement_questions?: unknown }).positionnement_questions,
  );
  if (!questions.length) {
    return {
      ok: false,
      error: "Créez le test de positionnement dans Super → Cursus, puis renvoyez-le.",
    };
  }
  const name = String((found.data as { name?: string }).name ?? "Cursus");
  const title =
    String((found.data as { positionnement_title?: string | null }).positionnement_title ?? "").trim() ||
    `Positionnement — ${name}`;
  return { ok: true, curriculumId, curriculumName: name, title, questions };
}
