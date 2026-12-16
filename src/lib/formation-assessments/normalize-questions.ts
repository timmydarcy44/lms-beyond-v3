import type { AssessmentQuestion } from "@/lib/formation-assessments/types";

export function normalizeAssessmentQuestions(raw: unknown): AssessmentQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q, index) => {
      const row = (q && typeof q === "object" ? q : {}) as Record<string, unknown>;
      const typeRaw = String(row.type || "text");
      const type: AssessmentQuestion["type"] =
        typeRaw === "scale" ||
        typeRaw === "single" ||
        typeRaw === "text" ||
        typeRaw === "section" ||
        typeRaw === "nps" ||
        typeRaw === "multi"
          ? typeRaw
          : "text";
      const id = String(row.id || `q${index + 1}`).trim() || `q${index + 1}`;
      const prompt = String(row.prompt || "").trim();
      if (!prompt) return null;
      const question: AssessmentQuestion = { id, prompt, type };
      if (type === "scale" || type === "nps") {
        question.min = Number(row.min ?? (type === "nps" ? 0 : 1));
        question.max = Number(row.max ?? (type === "nps" ? 10 : 5));
        if (Array.isArray(row.labels) && row.labels.length >= 2) {
          question.labels = [String(row.labels[0]), String(row.labels[1])];
        }
      }
      if ((type === "single" || type === "multi") && Array.isArray(row.options)) {
        question.options = row.options.map(String).filter(Boolean);
      }
      if (typeof row.correct === "string" && row.correct.trim()) {
        question.correct = row.correct.trim();
      }
      if (typeof row.partId === "string" && row.partId.trim()) {
        question.partId = row.partId.trim();
      }
      if (row.sectionLabel) {
        question.sectionLabel = String(row.sectionLabel);
      }
      return question;
    })
    .filter(Boolean) as AssessmentQuestion[];
}
