import { z } from "zod";
import { htmlToPlain } from "@/lib/lms/html-plain";
import type { CourseBuilderSnapshot } from "@/types/course-builder";
import { isCourseNodeVisible } from "@/lib/courses/visible-structure";

export type CoachQuizScope = "chapter" | "read" | "course";
export type CoachOpenVerdict = "mastered" | "partial" | "review";

export type CoachPassage = {
  id: string;
  title: string;
  sourceRef: string;
  text: string;
  seen: boolean;
  chapterId: string;
};

export const CoachClosedQuestionSchema = z.object({
  type: z.literal("closed"),
  question: z.string().min(8),
  options: z.array(z.string().min(1)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(4),
  sourceRef: z.string().min(1),
});

export const CoachOpenQuestionSchema = z.object({
  type: z.literal("open"),
  question: z.string().min(8),
  expectedPoints: z.array(z.string().min(2)).min(2).max(4),
  modelAnswer: z.string().min(8),
  sourceRef: z.string().min(1),
});

export const CoachQuizQuestionSchema = z.discriminatedUnion("type", [
  CoachClosedQuestionSchema,
  CoachOpenQuestionSchema,
]);

export const CoachQuizSchema = z.object({
  questions: z.array(CoachQuizQuestionSchema).min(1).max(10),
});

export const CoachOpenGradeSchema = z.object({
  covered: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  verdict: z.enum(["mastered", "partial", "review"]),
  offTopic: z.boolean().default(false),
  relance: z.string().optional(),
});

export type CoachQuizQuestion = z.infer<typeof CoachQuizQuestionSchema>;
export type CoachClosedQuestion = z.infer<typeof CoachClosedQuestionSchema>;
export type CoachOpenQuestion = z.infer<typeof CoachOpenQuestionSchema>;
export type CoachOpenGrade = z.infer<typeof CoachOpenGradeSchema>;

export function studioCoachGreeting(firstName: string | null | undefined) {
  const hi = firstName?.trim() ? `Salut ${firstName.trim()} 👋` : "Salut 👋";
  return `${hi} Je connais tout le contenu de ta formation. Pose-moi une question ou lance un quiz quand tu veux, même en cours de lecture.`;
}

export function looksLikeQuizRequest(text: string) {
  return /\b(quiz|teste[- ]?moi|interroge[- ]?moi|évalue[- ]?moi|evalue[- ]?moi)\b/i.test(text);
}

export function optionLetter(index: number) {
  return String.fromCharCode(65 + index);
}

export function quizMixCounts(total: number) {
  const n = total === 3 || total === 10 ? total : 5;
  const open = Math.round(n * 0.4);
  return { total: n, open, closed: n - open };
}

/** Commence par une fermée, ~60 % fermées, jamais deux ouvertes d’affilée. */
export function arrangeCoachQuiz(
  questions: CoachQuizQuestion[],
  total = 5,
): CoachQuizQuestion[] {
  const { closed: needClosed, open: needOpen, total: n } = quizMixCounts(total);
  const closed = questions.filter((row): row is CoachClosedQuestion => row.type === "closed").slice(0, needClosed);
  const open = questions.filter((row): row is CoachOpenQuestion => row.type === "open").slice(0, needOpen);
  const out: CoachQuizQuestion[] = [];
  let c = 0;
  let o = 0;
  for (let i = 0; i < n; i += 1) {
    const lastOpen = out[out.length - 1]?.type === "open";
    const closedLeft = closed.length - c;
    const openLeft = open.length - o;
    const slotsLeft = n - i;
    const closedNeeded = needClosed - c;
    const mustClosed = lastOpen || openLeft === 0 || closedNeeded >= slotsLeft;
    const wantOpen = !mustClosed && o < needOpen && openLeft > 0 && (i % 2 === 1 || closedLeft === 0);
    if (wantOpen) {
      out.push(open[o]);
      o += 1;
    } else if (closedLeft) {
      out.push(closed[c]);
      c += 1;
    } else if (openLeft && !lastOpen) {
      out.push(open[o]);
      o += 1;
    } else if (closedLeft) {
      out.push(closed[c]);
      c += 1;
    }
  }
  return out;
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findCoachPassage(ref: string, passages: CoachPassage[]) {
  const key = fold(ref);
  if (!key) return null;
  return (
    passages.find((row) => row.id === ref) ||
    passages.find((row) => fold(row.sourceRef) === key) ||
    passages.find((row) => key.includes(fold(row.title)) || fold(row.title).includes(key)) ||
    null
  );
}

export function formatCoachMaterial(passages: CoachPassage[]) {
  return passages
    .map((row) => `### ${row.sourceRef}\nid: ${row.id}\n${row.text}`)
    .join("\n\n")
    .slice(0, 14000);
}

export function collectCoachPassages(
  snapshot: CourseBuilderSnapshot | null,
  progressOf: (id: string) => { state: string; percent: number | null },
): CoachPassage[] {
  const out: CoachPassage[] = [];
  let chapterNumber = 0;
  for (const section of snapshot?.sections ?? []) {
    if (section.deleted_at || !isCourseNodeVisible(section)) continue;
    for (const chapter of section.chapters ?? []) {
      if (chapter.deleted_at || !isCourseNodeVisible(chapter)) continue;
      chapterNumber += 1;
      const chapterId = String(chapter.id);
      const chapterTitle = chapter.title?.trim() || `Chapitre ${chapterNumber}`;
      const chapterText = htmlToPlain(String(chapter.content || chapter.summary || "")).slice(0, 1800);
      const chapterSeen =
        progressOf(chapterId).state === "completed" || (progressOf(chapterId).percent ?? 0) >= 100;
      if (chapterText) {
        out.push({
          id: chapterId,
          title: chapterTitle,
          sourceRef: `Chapitre ${chapterNumber} · ${chapterTitle}`,
          text: chapterText,
          seen: chapterSeen,
          chapterId,
        });
      }
      for (const sub of chapter.subchapters ?? []) {
        if (sub.deleted_at || !isCourseNodeVisible(sub)) continue;
        const id = String(sub.id);
        const title = sub.title?.trim() || "Sans titre";
        const text = htmlToPlain(String(sub.content || sub.summary || "")).slice(0, 1800);
        if (!text) continue;
        const seen = progressOf(id).state === "completed" || (progressOf(id).percent ?? 0) >= 100;
        out.push({
          id,
          title,
          sourceRef: `Chapitre ${chapterNumber} · ${title}`,
          text,
          seen: seen || chapterSeen,
          chapterId,
        });
      }
    }
  }
  return out;
}

export function passagesForScope(
  passages: CoachPassage[],
  scope: CoachQuizScope,
  chapterId: string | null,
) {
  if (scope === "chapter") {
    const id = chapterId || passages[0]?.chapterId || "";
    return passages.filter((row) => row.chapterId === id);
  }
  if (scope === "read") return passages.filter((row) => row.seen);
  return passages;
}
