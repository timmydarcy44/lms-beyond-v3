import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { resolveAssessmentTemplate } from "@/lib/formation-assessments/resolve-template";

/** Aperçu questionnaire (staff) — sans tentative persistée. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const kind = String(url.searchParams.get("kind") || "positionnement").trim();
  if (kind !== "eval_formateur" && !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const courseId = String(url.searchParams.get("courseId") || "").trim() || null;
  const curriculumId = String(url.searchParams.get("curriculumId") || "").trim();

  if (kind === "positionnement" && curriculumId) {
    const {
      titreFromCursus,
      buildPositionnementQuestions,
      positionnementTitleFor,
      isLegacyScalePositionnement,
    } = await import("@/lib/cfa/positionnement-questions");
    const { stripCorrectAnswers } = await import("@/lib/cfa/positionnement-exam");
    const { normalizeAssessmentQuestions } = await import("@/lib/formation-assessments/normalize-questions");
    const found = await service
      .from("school_curricula")
      .select("id, name, code, positionnement_title, positionnement_questions")
      .eq("id", curriculumId)
      .maybeSingle();
    if (!found.data) return NextResponse.json({ error: "Cursus introuvable" }, { status: 404 });
    let questions = normalizeAssessmentQuestions(
      (found.data as { positionnement_questions?: unknown }).positionnement_questions,
    );
    const titre = titreFromCursus(
      String((found.data as { code?: string | null }).code ?? ""),
      String((found.data as { name?: string }).name ?? ""),
    );
    const stale = !questions.length || isLegacyScalePositionnement(questions);
    if (stale) questions = buildPositionnementQuestions(titre);
    const storedTitle = String((found.data as { positionnement_title?: string | null }).positionnement_title ?? "").trim();
    const title = stale || !storedTitle ? positionnementTitleFor(titre) : storedTitle;
    return NextResponse.json({
      kind,
      title,
      course_title: String((found.data as { name?: string }).name ?? ""),
      questions: stripCorrectAnswers(questions),
      source: "cursus",
    });
  }

  const template = await resolveAssessmentTemplate(service, {
    kind,
    trainingCourseId: courseId,
  });
  if (!template) {
    return NextResponse.json({ error: "Gabarit introuvable" }, { status: 404 });
  }

  let courseTitle: string | null = null;
  if (courseId) {
    const { data: course } = await service
      .from("training_courses")
      .select("title")
      .eq("id", courseId)
      .maybeSingle();
    courseTitle = course?.title ? String(course.title) : null;
  }

  return NextResponse.json({
    kind,
    title: template.title,
    course_title: courseTitle,
    questions: template.questions,
    source: template.source,
  });
}
