'use client';

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import "katex/dist/katex.min.css";

import { EmbeddedLessonResource } from "@/components/apprenant/embedded-lesson-resource";
import { LessonSmartAssist } from "@/components/apprenant/lesson-smart-assist";
import { ByoundCardsPrompt, type ByoundCardsReview } from "@/components/apprenant/byound-cards-prompt";
import { CourseContentFeedbackFab } from "@/components/lms/course-content-feedback-fab";
import { ReadingContent } from "@/components/lms/ReadingContent";
import { splitSectionTitle } from "@/lib/lms/reading-transform";
import { markLeafDone, readLeafDone } from "@/lib/learning/leaf-done";
import { gatingQuizzes, moduleGateMessage, quizScoreStorageKey, unmetGateForLesson } from "@/lib/lms/module-gate";
import { readModuleOpenRule, scheduleLockForLesson } from "@/lib/lms/module-open";
import { InterviewLessonCard } from "@/components/apprenant/interview-lesson-card";
import { LearningStrategyModal } from "@/components/apprenant/learning-strategy-modal";
import { LessonReaderShell, type ReaderPart } from "@/components/apprenant/lesson-reader-shell";
import { ReadingNotesPanel } from "@/components/apprenant/reading-notes-panel";
import { stampNoteBlocks } from "@/lib/lms/html-plain";
import { revealReadingAnchor } from "@/lib/lms/reading-notes";
import { CaseStudyWorkspace } from "@/components/apprenant/CaseStudyWorkspace";
import { WorkshopLearnerView } from "@/components/apprenant/workshop-learner-view";
import { workshopMode } from "@/lib/workshops/workshop-block";
import { FlashcardPlayer, type FlashcardItem } from "@/components/beyond-flash/FlashcardPlayer";
import { useDyslexiaMode } from "@/components/apprenant/dyslexia-mode-provider";
import { usePomodoro } from "@/components/apprenant/pomodoro-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  groupLessonsForOutline,
  outlineKeysContainingLesson,
} from "@/lib/apprenant/lesson-outline-groups";
import { GameBlockPlayer } from "@/components/serious-games/GameBlockPlayer";
import { GameIntroCard } from "@/components/lms/game-intro-card";
import { ScormPlayer } from "@/components/lms/scorm-player";
import { isScormMediaUrl, launchPathFromScormMedia } from "@/lib/lms/scorm-package";
import { setDashboardSpace, type DashboardSpace } from "@/lib/dashboard/space";
import { extractStandaloneHtmlDocument, isHtmlGameUrl, toInteractiveGameFrameSrc } from "@/lib/course-builder/html-game";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Clock,
  Cone,
  CircleCheck,
  FileText,
  Headphones,
  PlayCircle,
  X,
  ClipboardCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  SquareArrowOutUpRight,
  Trophy,
  MessageCircle,
  Library,
  NotebookPen,
  Gamepad2,
} from "lucide-react";
import type {
  LearnerDetail,
  LearnerFlashcard,
  LearnerLesson,
  LearnerModule,
} from "@/lib/queries/apprenant";

function stripLessonNumber(title: string) {
  return title.replace(/^\d+(?:\.\d+)*\s*[—–\-:.]*\s*/, "").trim() || title;
}

function partCodeFromTitle(title: string, index: number) {
  const match = title.match(/^(\d+(?:\.\d+)?)/);
  return match?.[1] ?? String(index + 1);
}

function readerMark(lesson: LearnerLesson): "quiz" | "game" | "interview" | "atelier" | undefined {
  const type = String(lesson.type ?? "");
  const title = String(lesson.title ?? "");
  if (lesson.kind === "quiz" || type === "quiz" || lesson.quiz_id || extractLinkedQuizTestId(lesson)) return "quiz";
  if (isInterviewLikeLesson(lesson)) return "interview";
  if (lesson.kind === "case_study" && workshopMode(lesson.workshop) === "atelier") return "atelier";
  if (type === "interactive_game" || /jeu\s+interactif/i.test(title)) return "game";
  return undefined;
}

function readingNodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((item) => readingNodeText(item)).join("");
  return "";
}

function prepareReadingHtml(html: string, title: string) {
  const plain = stripLessonNumber(title).toLowerCase();
  const withoutDuplicate = html.replace(/^\s*<(h1|h2)[^>]*>([\s\S]*?)<\/\1>/i, (block, _tag, inner) => {
    const text = String(inner).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    const stripped = stripLessonNumber(text).toLowerCase();
    return stripped === plain || text === plain ? "" : block;
  });
  return stampNoteBlocks(withoutDuplicate.replace(
    /<(h2|h3|p|strong)[^>]*>\s*(?:<strong>)?\s*À retenir\s*(?:<\/strong>)?\s*<\/\1>\s*((?:<p[\s\S]*?<\/p>|<ul[\s\S]*?<\/ul>)?)/i,
    (_all, _tag, body) =>
      `<aside class="lesson-reader__callout"><span class="lesson-reader__callout-icon" aria-hidden="true">💡</span><div><p class="lesson-reader__callout-label">À retenir</p>${body || ""}</div></aside>`,
  ));
}
import TestFlow from "@/app/dashboard/student/learning/tests/[slug]/test-flow";
import type { TestQuestion } from "@/hooks/use-test-sessions";
import { normalizeTestQuestions } from "@/lib/tests/normalize-test-questions";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractLinkedQuizTestId = (lesson: any): string | null => {
  if (lesson?.quiz_id) return String(lesson.quiz_id);
  const raw = String(lesson?.description ?? lesson?.content ?? "");
  const match = raw.match(/testId=([0-9a-f-]{36})/i);
  return match?.[1] ?? null;
};

function isInterviewLikeLesson(lesson: unknown): boolean {
  const L = lesson as Record<string, unknown> | null;
  if (!L) return false;
  if (L.kind === "experiential_interview") return true;
  if (String(L.interview_context ?? "").trim()) return true;
  return /entretien\s+exp[eé]rientiel/i.test(String(L.title ?? ""));
}

const extractYouTubeId = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const isYouTube =
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtu.be" ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube-nocookie.com");
    if (!isYouTube) return null;

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id || null;
    }

    if (parsed.pathname.startsWith("/embed/") || parsed.pathname.startsWith("/shorts/")) {
      const id = parsed.pathname.split("/")[2];
      return id || null;
    }

    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
};

const CHAPTER_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Identifiants à utiliser pour API flashcards + clés localStorage (`flashcards-{course}-{id}`).
 * Fait le pont id snapshot (ex. chapter-…) ↔ UUID chapitre en base.
 */
async function resolveFlashcardStorageScopeIds(
  courseId: string,
  lesson: LearnerLesson,
): Promise<string[]> {
  const ids = new Set<string>();
  ids.add(String(lesson.id));
  const db = lesson.dbChapterId?.trim();
  if (db) ids.add(db);

  const lid = String(lesson.id);
  if (courseId && !CHAPTER_UUID_RE.test(lid)) {
    try {
      const res = await fetch("/api/chapters/find-by-local-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, localChapterId: lid }),
      });
      if (res.ok) {
        const j = (await res.json()) as { chapterId?: string };
        const found = j?.chapterId?.trim();
        if (found && CHAPTER_UUID_RE.test(found)) ids.add(found);
      }
    } catch {
      // ignore
    }
  }
  return [...ids];
}

const LESSON_OUTLINE_COLLAPSED_KEY = "lms-lesson-outline-collapsed";
const LESSON_OUTLINE_EXPANDED_GROUPS_KEY = "lms-lesson-outline-expanded-groups";

function flashcardsFetchUrl(courseId: string, scopeId: string): string {
  const base = `/api/flashcards?courseId=${encodeURIComponent(courseId)}`;
  return `${base}&chapterKey=${encodeURIComponent(scopeId)}`;
}

const normalizeVideoUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const videoId = extractYouTubeId(trimmed);
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?rel=0`;
  }

  return trimmed;
};

/** Le bloc vidéo de l'éditeur est un div vide : l'iframe n'existe que dans l'éditeur. */
const hydrateStoredVideos = (html: string): string => {
  if (!html || !/data-video-block|data-youtube-video/i.test(html)) return html;
  return html.replace(/<div\b([^>]*\bdata-video-block\b[^>]*)>\s*<\/div>/gi, (_full, attrs: string) => {
    const src = String(attrs).match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]?.trim();
    if (!src) return "";
    const provider = String(attrs).match(/\bprovider\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    const url = normalizeVideoUrl(src) ?? src;
    const safeUrl = url.replace(/"/g, "&quot;");
    if (provider === "file" || /\.(mp4|webm|mov)(\?|$)/i.test(url)) {
      return `<video controls playsinline src="${safeUrl}" style="width:100%;border-radius:16px"></video>`;
    }
    return `<div class="lesson-reader__inline-video"><iframe src="${safeUrl}" title="Vidéo" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  });
};

const stripYoutubeLinkFromContent = (content: string, url: string): string => {
  if (!content || !url) return content;
  let updated = content;

  const escapedUrl = escapeRegExp(url);
  const htmlEncodedUrl = escapeRegExp(url.replace(/&/g, '&amp;'));

  const anchorRegex = new RegExp(
    `<a[^>]*href="[^"]*${escapedUrl}[^"]*"[^>]*>[\\s\\S]*?<\\/a>`,
    'gi',
  );
  const anchorRegexEncoded = new RegExp(
    `<a[^>]*href="[^"]*${htmlEncodedUrl}[^"]*"[^>]*>[\\s\\S]*?<\\/a>`,
    'gi',
  );

  updated = updated.replace(anchorRegex, '');
  updated = updated.replace(anchorRegexEncoded, '');

  const plainRegex = new RegExp(escapedUrl, 'g');
  const plainRegexEncoded = new RegExp(htmlEncodedUrl, 'g');

  updated = updated.replace(plainRegex, '');
  updated = updated.replace(plainRegexEncoded, '');

  // Nettoyer les paragraphes vides créés par la suppression
  updated = updated.replace(/<p>\s*<\/p>/g, '');

  return updated.trim();
};

/**
 * Le lecteur dédié affiche déjà la vidéo. Le HTML CMS peut encore contenir iframe / div 16:9 /
 * figure WordPress → même hauteur que le lecteur = gros blanc sous la vidéo du haut.
 */
const stripYoutubeEmbedsFromHtml = (html: string): string => {
  if (!html) return html;
  const hints =
    /youtube\.com|youtu\.be|youtube-nocookie/i.test(html) ||
    /<iframe/i.test(html) ||
    /<embed/i.test(html) ||
    /<object/i.test(html);
  if (!hints) return html;

  let s = html;
  // Toute iframe dont le bloc cite YouTube (embed, watch, shorts, nocookie, youtu.be) — laisse Vimeo etc.
  for (let r = 0; r < 24; r += 1) {
    const next = s.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi, (block) =>
      /youtube\.com|youtu\.be|youtube-nocookie/i.test(block) ? "" : block,
    );
    if (next === s) break;
    s = next;
  }
  s = s.replace(
    /<iframe\b[^>]*(?:youtube\.com|youtu\.be|youtube-nocookie)[^>]*\/>\s*/gi,
    "",
  );
  for (let round = 0; round < 8; round += 1) {
    s = s.replace(
      /<iframe\b[^>]*\b(?:src|data-src)\s*=\s*["'][^"']*(?:youtube\.com|youtu\.be|youtube-nocookie)[^"']*["'][^>]*(?:\/>|>\s*<\/iframe\s*>)/gi,
      "",
    );
  }
  s = s.replace(/<embed\b[^>]*(?:youtube|youtu)[^>]*\/?>/gi, "");
  s = s.replace(/<object\b[^>]*(?:youtube|youtu)[^>]*>[\s\S]*?<\/object\s*>/gi, "");

  for (let i = 0; i < 12; i += 1) {
    const before = s;
    s = s.replace(/<figure\b[^>]*(?:wp-block-embed|is-type-video|wp-block-embed-youtube)[^>]*>[\s\S]*?<\/figure>/gi, "");
    s = s.replace(
      /<div\b[^>]*\bstyle\s*=\s*["'][^"']*padding-bottom\s*:\s*56\.25%[^"']*["'][^>]*>[\s\S]*?<\/div>/gi,
      "",
    );
    s = s.replace(
      /<div\b[^>]*\bstyle\s*=\s*["'][^"']*height\s*:\s*0[^"']*padding-bottom[^"']*56\.25%[^"']*["'][^>]*>[\s\S]*?<\/div>/gi,
      "",
    );
    s = s.replace(
      /<div\b[^>]*\bstyle\s*=\s*["'][^"']*padding-bottom[^"']*56\.25%[^"']*height\s*:\s*0[^"']*["'][^>]*>[\s\S]*?<\/div>/gi,
      "",
    );
    s = s.replace(/<div\b(?![^>]*\bsrc\s*=)[^>]*>\s*<\/div>/gi, "");
    s = s.replace(/<div\b(?![^>]*\bsrc\s*=)[^>]*\bdata-youtube-video\b[^>]*>\s*<\/div>/gi, "");
    s = s.replace(/<div\b(?![^>]*\bsrc\s*=)[^>]*\bdata-video-block\b[^>]*>\s*<\/div>/gi, "");
    s = s.replace(/<p\b[^>]*>\s*<\/p>/gi, "");
    if (s === before) break;
  }
  return s.trim();
};

type LessonPlayViewProps = {
  detail: LearnerDetail;
  modules: LearnerModule[];
  activeLesson: LearnerLesson;
  activeModule?: LearnerModule;
  videoSrc?: string | null;
  cardHref: string;
  /** Base des liens de leçon. Par défaut, `cardHref`. */
  lessonBaseHref?: string;
  flashcards: LearnerFlashcard[];
  previousLesson?: { id: string; title: string };
  nextLesson?: { id: string; title: string };
  courseId: string;
  courseTitle: string;
  /** Thème Jessica Contentin — sans impact sur Edge / catalog. */
  theme?: "edge" | "jessica";
  /** Parcours libre, sans verrou de quiz ni de calendrier. */
  preview?: boolean;
};

export function LessonPlayView({
  detail,
  modules,
  activeLesson,
  activeModule,
  videoSrc,
  cardHref,
  lessonBaseHref,
  flashcards,
  previousLesson,
  nextLesson,
  courseId,
  courseTitle,
  theme = "edge",
  preview = false,
}: LessonPlayViewProps) {
  const isJessica = theme === "jessica";
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("from");
    if (from === "expert" || from === "apprenant" || from === "formateur" || from === "ecole" || from === "salarie") {
      setDashboardSpace(from as DashboardSpace);
    }
  }, []);
  const [focusMode, setFocusMode] = useState(false);
  useEffect(() => {
    const id = "lesson-note-highlight-style";
    if (document.getElementById(id)) return;
    const style = document.createElement("style");
    style.id = id;
    style.textContent = "::highlight(lesson-note){background-color:#f6d56a;color:#1c1e26}";
    document.head.appendChild(style);
  }, []);
  useEffect(() => {
    const openNotes = () => setNotesOpen(true);
    window.addEventListener("open-reading-notes", openNotes);
    return () => window.removeEventListener("open-reading-notes", openNotes);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const blockId = params.get("noteBlock") ?? "";
    const excerpt = params.get("noteExcerpt") ?? "";
    if (!blockId && !excerpt) return;
    let tries = 0;
    let timer = 0;
    const tick = () => {
      const found = revealReadingAnchor(document, { blockId, offset: 0, excerpt });
      if (found) return;
      tries += 1;
      if (tries > 8) {
        toast.message("Ce passage a été modifié depuis votre note");
        return;
      }
      timer = window.setTimeout(tick, 250);
    };
    timer = window.setTimeout(tick, 200);
    return () => window.clearTimeout(timer);
  }, [activeLesson.id]);
  const [showLearningStrategyModal, setShowLearningStrategyModal] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [orgBranding, setOrgBranding] = useState<{ logoUrl: string | null; name: string | null }>({
    logoUrl: null,
    name: null,
  });
  const [showMobileOutline, setShowMobileOutline] = useState(false);
  const [progressMap, setProgressMap] = useState<Record<string, { state: string; percent: number | null }>>({});
  const [leafCompletedAt, setLeafCompletedAt] = useState<Record<string, string>>({});
  const [enrolledAt, setEnrolledAt] = useState<string | null | undefined>(undefined);
  const [scheduleReady, setScheduleReady] = useState(false);
  const [showCertificationOverlay, setShowCertificationOverlay] = useState(false);
  const [badgeConfig, setBadgeConfig] = useState<any>(null);
  const [linkedOpenBadges, setLinkedOpenBadges] = useState<Array<{ id: string; name: string; level: number | null }>>([]);
  const [caseAiAnalysis, setCaseAiAnalysis] = useState<string | null>(null);
  const [caseAiLoading, setCaseAiLoading] = useState(false);
  const [badgeDraft, setBadgeDraft] = useState({
    caseStudy: "",
    audioNotes: "",
    videoNotes: "",
    deliverableNotes: "",
  });
  const [pitchPreviewUrl, setPitchPreviewUrl] = useState<string | null>(null);
  const [pitchUploadedUrl, setPitchUploadedUrl] = useState<string | null>(null);
  const [pitchRecording, setPitchRecording] = useState(false);
  const [pitchUploading, setPitchUploading] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const [badgeSubmitting, setBadgeSubmitting] = useState(false);
  const [badgeSubmitted, setBadgeSubmitted] = useState(false);
  const [testStarted, setTestStarted] = useState(false);
  const [testQuestions, setTestQuestions] = useState<any[]>([]);
  const [testFlowMeta, setTestFlowMeta] = useState<{ title: string; minScore: number }>({ title: "", minScore: 70 });
  const [isLoadingTest, setIsLoadingTest] = useState(false);
  const [quizNavTick, setQuizNavTick] = useState(0);
  const [quizScores, setQuizScores] = useState<Record<string, number>>({});
  const [quizScoresReady, setQuizScoresReady] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const gameFrameRef = useRef<HTMLDivElement | null>(null);
  const [isBeyondFlashOpen, setIsBeyondFlashOpen] = useState(false);
  const [beyondFlashStorageEpoch, setBeyondFlashStorageEpoch] = useState(0);
  const [fetchedFlashcards, setFetchedFlashcards] = useState<LearnerFlashcard[]>([]);
  const [flashcardScopeIds, setFlashcardScopeIds] = useState<string[]>(() => {
    const s = new Set<string>([String(activeLesson.id)]);
    const db = activeLesson.dbChapterId?.trim();
    if (db) s.add(db);
    return [...s];
  });
  const [outlineCollapsed, setOutlineCollapsed] = useState(() => {
    try {
      return localStorage.getItem(LESSON_OUTLINE_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [outlineCollapsedReady, setOutlineCollapsedReady] = useState(false);
  const [expandedOutlineGroups, setExpandedOutlineGroups] = useState<Set<string>>(() => new Set());
  const { state: pomodoroState } = usePomodoro();
  const router = useRouter();
  const { isDyslexiaMode, toggleDyslexiaMode } = useDyslexiaMode();

  useEffect(() => {
    setOutlineCollapsedReady(true);
  }, []);

  useEffect(() => {
    const init = new Set<string>([String(activeLesson.id)]);
    const db = activeLesson.dbChapterId?.trim();
    if (db) init.add(db);
    setFlashcardScopeIds([...init]);

    if (!courseId) return;

    let cancelled = false;
    void resolveFlashcardStorageScopeIds(courseId, activeLesson).then((ids) => {
      if (!cancelled) setFlashcardScopeIds(ids);
    });
    return () => {
      cancelled = true;
    };
  }, [courseId, activeLesson.id, activeLesson.dbChapterId]);

  useEffect(() => {
    if (!outlineCollapsedReady) return;
    try {
      localStorage.setItem(LESSON_OUTLINE_COLLAPSED_KEY, outlineCollapsed ? "1" : "0");
    } catch {
      // ignore
    }
  }, [outlineCollapsed, outlineCollapsedReady]);

  useEffect(() => {
    const keysToOpen = new Set<string>();
    for (const module of modules) {
      const groups = groupLessonsForOutline(module.lessons ?? []);
      for (const k of outlineKeysContainingLesson(groups, activeLesson.id)) {
        keysToOpen.add(k);
      }
    }
    if (keysToOpen.size === 0) {
      const first = modules[0]?.lessons?.[0];
      if (first) keysToOpen.add(String(first.parentChapterId || first.id));
    }
    setExpandedOutlineGroups((prev) => {
      const next = new Set(prev);
      for (const k of keysToOpen) next.add(k);
      return next;
    });
  }, [activeLesson.id, modules]);

  useEffect(() => {
    if (!outlineCollapsedReady) return;
    try {
      localStorage.setItem(
        LESSON_OUTLINE_EXPANDED_GROUPS_KEY,
        JSON.stringify([...expandedOutlineGroups]),
      );
    } catch {
      // ignore
    }
  }, [expandedOutlineGroups, outlineCollapsedReady]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LESSON_OUTLINE_EXPANDED_GROUPS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        setExpandedOutlineGroups(new Set(parsed.map(String)));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!courseId || flashcards.length > 0) {
      setFetchedFlashcards([]);
      return;
    }
    const ids = flashcardScopeIds.length > 0 ? flashcardScopeIds : [String(activeLesson.id)];
    void Promise.all(
      ids.map((scopeId) =>
        fetch(flashcardsFetchUrl(courseId, scopeId))
          .then((r) => (r.ok ? r.json() : { flashcards: [] }))
          .catch(() => ({ flashcards: [] })),
      ),
    ).then((jsons) => {
      if (cancelled) return;
      const seen = new Set<string>();
      const merged: LearnerFlashcard[] = [];
      for (const j of jsons) {
        const rows = Array.isArray(j?.flashcards) ? j.flashcards : [];
        for (const row of rows) {
          const id = String((row as any).id ?? "");
          if (!id || seen.has(id)) continue;
          seen.add(id);
          merged.push({
            id,
            front: String((row as any).front ?? (row as any).question ?? ""),
            back: String((row as any).back ?? (row as any).answer ?? ""),
          });
        }
      }
      setFetchedFlashcards(merged);
    });
    return () => {
      cancelled = true;
    };
  }, [activeLesson.id, courseId, flashcards.length, flashcardScopeIds.join("\0")]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/organizations/nav-branding", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const b = json?.branding;
        setOrgBranding({
          logoUrl: typeof b?.logoUrl === "string" && b.logoUrl.trim() ? b.logoUrl.trim() : null,
          name: typeof b?.name === "string" && b.name.trim() ? b.name.trim() : null,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
      } catch {
        // ignore
      }
      if (pitchPreviewUrl) {
        URL.revokeObjectURL(pitchPreviewUrl);
      }
    };
  }, [pitchPreviewUrl]);

  const beyondFlashCards = useMemo<FlashcardItem[]>(() => {
    const mergedIn = [...(flashcards ?? []), ...fetchedFlashcards];
    const fromDb = mergedIn.map((c) => ({
      id: String(c.id),
      front: String((c as any).front ?? (c as any).question ?? ""),
      back: String((c as any).back ?? (c as any).answer ?? ""),
    }));

    const scopeSet = new Set(
      flashcardScopeIds.length > 0 ? flashcardScopeIds : [String(activeLesson.id)],
    );
    let fromLocal: FlashcardItem[] = [];
    try {
      const storageKeys = [...new Set([...scopeSet].map((id) => `flashcards-${courseId}-${id}`))];
      for (const k1 of storageKeys) {
        const raw = localStorage.getItem(k1);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) continue;
        const chunk = parsed
          .filter(
            (f: any) =>
              scopeSet.has(String(f.chapter_id ?? "")) ||
              scopeSet.has(String(f.local_chapter_ref ?? "")),
          )
          .map((f: any, idx: number) => ({
            id: String(f.id ?? `local-${idx}`),
            front: String(f.front ?? f.question ?? ""),
            back: String(f.back ?? f.answer ?? ""),
          }))
          .filter((x) => x.front.trim() && x.back.trim());
        fromLocal = fromLocal.concat(chunk);
      }
    } catch {
      // ignore
    }

    const merged = [...fromDb, ...fromLocal];
    const seen = new Set<string>();
    return merged.filter((c) => {
      const key = `${c.front}||${c.back}`.trim();
      if (!key) return false;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [
    flashcards,
    fetchedFlashcards,
    courseId,
    activeLesson.id,
    beyondFlashStorageEpoch,
    flashcardScopeIds.join("\0"),
  ]);

  useEffect(() => {
    const bump = () => setBeyondFlashStorageEpoch((n) => n + 1);
    bump();
    const prefixes =
      flashcardScopeIds.length > 0
        ? flashcardScopeIds.map((id) => `flashcards-${courseId}-${id}`)
        : [`flashcards-${courseId}-${String(activeLesson.id)}`];
    const onStorage = (e: StorageEvent) => {
      if (e.key && prefixes.includes(e.key)) bump();
    };
    const onLocalWrite = (e: Event) => {
      const key = (e as CustomEvent<{ key?: string }>).detail?.key;
      if (key && prefixes.includes(key)) bump();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("flashcards-storage-updated", onLocalWrite as EventListener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("flashcards-storage-updated", onLocalWrite as EventListener);
    };
  }, [courseId, activeLesson.id, flashcardScopeIds.join("\0")]);

  const handleReturnToOverview = () => {
    if (cardHref) {
      router.push(cardHref);
    } else {
      router.back();
    }
  };
  const handleOpenLearningStrategy = () => {
    setShowLearningStrategyModal(true);
  };

  const openCertificationOverlay = async () => {
    setShowCertificationOverlay(true);
    setBadgeSubmitted(false);
    setBadgeConfig(null);
    setLinkedOpenBadges([]);
    try {
      const res = await fetch(`/api/earner/certification/badge?courseId=${encodeURIComponent(courseId)}`);
      const json = await res.json();
      setBadgeConfig(json?.badge ?? null);
      setLinkedOpenBadges(Array.isArray(json?.linkedOpenBadges) ? json.linkedOpenBadges : []);
    } catch {
      setBadgeConfig(null);
      setLinkedOpenBadges([]);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("certify") !== "1") return;
    void openCertificationOverlay();
    // Ouverture demandée depuis la page chapitre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const fireConfetti = async () => {
    // Best-effort confetti: uses canvas-confetti if available, else fallback particles.
    try {
      const mod: any = await import("canvas-confetti");
      const confetti = mod?.default ?? mod;
      if (typeof confetti === "function") {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.7 },
          colors: ["#D4AF37", "#C0C0C0", "#7C3AED", "#E50914"],
        });
        return;
      }
    } catch {
      // fallback below
    }
    const canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.pointerEvents = "none";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const particles = Array.from({ length: 120 }).map(() => ({
      x: canvas.width / 2,
      y: canvas.height * 0.65,
      vx: (Math.random() - 0.5) * 10,
      vy: -Math.random() * 12 - 6,
      r: Math.random() * 4 + 2,
      a: 1,
      c: ["#D4AF37", "#C0C0C0", "#7C3AED", "#E50914"][Math.floor(Math.random() * 4)],
    }));
    const start = performance.now();
    const tick = (t: number) => {
      const dt = (t - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.vy += 20 * 0.016;
        p.x += p.vx;
        p.y += p.vy;
        p.a = Math.max(0, 1 - dt / 1.2);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (dt < 1.2) requestAnimationFrame(tick);
      else canvas.remove();
    };
    requestAnimationFrame(tick);
  };
  
  const linkedQuizTestId = useMemo(() => extractLinkedQuizTestId(activeLesson as any), [activeLesson]);
  const flatLessons = useMemo(() => modules.flatMap((m) => m.lessons ?? []), [modules]);

  const isExperientialInterviewLesson = useMemo(() => {
    const L = activeLesson as Record<string, unknown>;
    const kind = String(L.kind ?? "");
    if (kind === "experiential_interview") return true;
    if (String(L.interview_context ?? "").trim()) return true;
    return /entretien\s+expérientiel/i.test(String(L.title ?? ""));
  }, [activeLesson]);

  const interviewContext = useMemo(() => {
    const direct = String((activeLesson as any).interview_context ?? "").trim();
    if (direct) return direct;
    if (!isExperientialInterviewLesson) return "";
    const parentId = String((activeLesson as any).parentChapterId ?? "");
    const parts: string[] = [];
    for (const lesson of flatLessons) {
      const L = lesson as Record<string, unknown>;
      if (parentId && String(L.parentChapterId ?? "") !== parentId) continue;
      if (L.id === activeLesson.id) continue;
      if (L.kind === "quiz" || L.kind === "experiential_interview") continue;
      const text = String(L.description ?? "")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (text) parts.push(text);
    }
    return parts.join("\n\n").trim().slice(0, 14_000);
  }, [activeLesson, flatLessons, isExperientialInterviewLesson]);

  const isQuizLesson =
    (activeLesson as any).kind === "quiz" || Boolean(linkedQuizTestId) || (activeLesson as any).type === "quiz";
  const isTestLessonKind = (activeLesson as any).kind === "test" || activeLesson.type === "test";
  const isTestFlow = (isTestLessonKind || isQuizLesson) && !isExperientialInterviewLesson;

  const embeddedResourceId = useMemo(() => {
    const id = String((activeLesson as any).resource_id ?? "").trim();
    return id || null;
  }, [activeLesson]);

  const isResourceLesson = useMemo(
    () => (activeLesson as any).kind === "resource" || Boolean(embeddedResourceId),
    [activeLesson, embeddedResourceId],
  );
  const isAtelierLesson =
    activeLesson.kind === "case_study" && workshopMode(activeLesson.workshop) === "atelier";
  
  // Le mode focus est géré automatiquement par PomodoroFocusManager
  // On garde focusMode pour l'affichage local (masquer les flashcards, etc.)
  useEffect(() => {
    const isPomodoroFocus = pomodoroState.phase === "work" && pomodoroState.isActive;
    setFocusMode(isPomodoroFocus);
  }, [pomodoroState.phase, pomodoroState.isActive]);

  const lessonHref = useMemo(
    () => (lessonId: string) => `${lessonBaseHref ?? cardHref}/play/${lessonId}`,
    [cardHref, lessonBaseHref],
  );

  useEffect(() => {
    if (!courseId) return;
    let ignore = false;
    fetch(`/api/courses/${courseId}/structure`, { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (ignore) return;
        if (!json) {
          setScheduleReady(true);
          return;
        }
        const next: Record<string, { state: string; percent: number | null }> = {};
        const readProgress = (row: { state?: string; percent?: number | null } | null | undefined) => ({
          state: String(row?.state ?? "none"),
          percent: typeof row?.percent === "number" ? row.percent : null,
        });
        for (const section of json.sections ?? []) {
          for (const chapter of section.chapters ?? []) {
            if (chapter?.id) next[String(chapter.id)] = readProgress(chapter.ownProgress ?? { state: "none", percent: null });
            for (const sub of chapter.subchapters ?? []) {
              if (sub?.id) next[String(sub.id)] = readProgress(sub.learnerProgress);
            }
          }
        }
        for (const leafId of readLeafDone(courseId)) {
          next[leafId] = { state: "completed", percent: 100 };
        }
        setProgressMap(next);
        const completed = json.leafCompletedAt && typeof json.leafCompletedAt === "object" ? json.leafCompletedAt : {};
        setLeafCompletedAt(completed as Record<string, string>);
        setEnrolledAt(json.enrollmentKnown ? (typeof json.enrolledAt === "string" ? json.enrolledAt : null) : undefined);
        setScheduleReady(true);
      })
      .catch(() => {
        if (!ignore) setScheduleReady(true);
      });
    return () => {
      ignore = true;
    };
  }, [courseId, activeLesson.id]);

  const reader = useMemo(() => {
    const moduleIndex = Math.max(0, modules.findIndex((module) => module.id === activeModule?.id));
    const groups = groupLessonsForOutline(activeModule?.lessons ?? []);
    const parts: ReaderPart[] = groups.map((group, index) => {
      const children = group.items.filter((item) => item.id !== group.chapter?.id);
      const chapter = group.chapter;
      const source = chapter ? [chapter, ...children] : children;
      const scoreOf = (id: string) => {
        const row = progressMap[id];
        if (!row || row.state === "none") return 0;
        if (row.state === "completed") return 100;
        return row.percent ?? 0;
      };
      const done = source.filter((item) => progressMap[item.id]?.state === "completed").length;
      return {
        id: group.key,
        title: stripLessonNumber(chapter?.title || source[0]?.title || `Partie ${index + 1}`),
        href: chapter ? lessonHref(chapter.id) : undefined,
        done,
        total: source.length,
        items: source.map((item, itemIndex) => ({
          id: item.id,
          href: lessonHref(item.id),
          title: chapter && item.id === chapter.id && children.length ? "Lire le chapitre" : stripLessonNumber(item.title),
          percent: scoreOf(item.id) || null,
          status: item.id === activeLesson.id ? "current" : progressMap[item.id]?.state === "completed" ? "done" : "todo",
          mark: itemIndex === 0 && chapter && item.id === chapter.id && children.length ? undefined : readerMark(item),
        })),
      };
    });
    const current = parts.find((part) => part.items.some((item) => item.id === activeLesson.id)) ?? parts[0];
    const flat = parts.flatMap((part) => part.items);
    const position = Math.max(0, flat.findIndex((item) => item.id === activeLesson.id));
    const localIndex = Math.max(0, current?.items.findIndex((item) => item.id === activeLesson.id) ?? 0);
    const chapterDone = parts.reduce((sum, part) => sum + part.done, 0);
    const chapterTotal = parts.reduce((sum, part) => sum + part.total, 0);
    const chapterPercent = chapterTotal
      ? Math.round(
          parts.reduce(
            (sum, part) => sum + part.items.reduce((inner, item) => inner + (item.status === "done" ? 100 : item.percent ?? 0), 0),
            0,
          ) / chapterTotal,
        )
      : 0;
    const code = partCodeFromTitle(groups.find((group) => group.key === current?.id)?.chapter?.title || current?.title || "", Math.max(0, parts.findIndex((part) => part.id === current?.id)));
    return { moduleIndex, parts, current, flat, position, localIndex, chapterDone, chapterTotal, chapterPercent, code };
  }, [activeLesson.id, activeModule?.id, activeModule?.lessons, lessonHref, modules, progressMap]);
  const entretienHref = `${lessonHref(activeLesson.id)}/entretien`;

  const isQuizLikeLesson = (lesson: unknown) => {
    const L = lesson as Record<string, unknown> | null;
    if (!L) return false;
    return L.kind === "quiz" || L.type === "quiz" || Boolean(extractLinkedQuizTestId(L));
  };

  const getQuizTestIdFromLesson = (lesson: unknown): string | null => {
    const L = lesson as Record<string, unknown>;
    const linked = extractLinkedQuizTestId(L);
    if (linked) return linked;
    if (L.quiz_id) return String(L.quiz_id);
    if (typeof L.id === "string" && L.id.startsWith("test-")) return L.id.replace(/^test-/, "");
    return null;
  };

  const readQuizDoneClient = (testId: string | null) => {
    if (!testId || typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(`lms:quiz-done:${testId}`) === "1";
    } catch {
      return false;
    }
  };

  const readInterviewDoneClient = (lessonId: string | null) => {
    if (!lessonId || typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(`lms:interview-done:${lessonId}`) === "1";
    } catch {
      return false;
    }
  };

  const activeFlatIdx = useMemo(() => flatLessons.findIndex((l) => l.id === activeLesson.id), [flatLessons, activeLesson.id]);
  const nextFlatLesson = activeFlatIdx >= 0 && activeFlatIdx < flatLessons.length - 1 ? flatLessons[activeFlatIdx + 1] : null;

  const activeQuizTestId = useMemo(() => getQuizTestIdFromLesson(activeLesson), [activeLesson]);

  const quizDoneForActiveLesson = useMemo(() => {
    if (!isQuizLikeLesson(activeLesson)) return true;
    void quizNavTick;
    // Align first client paint with SSR: sessionStorage is unavailable on the server,
    // so reading it before mount causes hydration mismatches on quiz lesson nav links.
    if (!mounted) return false;
    return readQuizDoneClient(activeQuizTestId);
  }, [activeLesson, activeQuizTestId, quizNavTick, mounted]);

  const interviewDoneForActiveLesson = useMemo(() => {
    if (!isInterviewLikeLesson(activeLesson)) return true;
    void quizNavTick;
    if (!mounted) return false;
    return readInterviewDoneClient(activeLesson.id);
  }, [activeLesson, quizNavTick, mounted]);

  const nextLessonIsQuiz = Boolean(nextFlatLesson && isQuizLikeLesson(nextFlatLesson));
  const nextLessonIsInterview = Boolean(nextFlatLesson && isInterviewLikeLesson(nextFlatLesson));
  const accessQuizTestId =
    nextLessonIsQuiz && !isQuizLikeLesson(activeLesson) ? getQuizTestIdFromLesson(nextFlatLesson) : null;
  const accessQuizHref = accessQuizTestId
    ? `/quiz?testId=${encodeURIComponent(accessQuizTestId)}`
    : nextLessonIsQuiz && nextFlatLesson && !isQuizLikeLesson(activeLesson)
      ? lessonHref(nextFlatLesson.id)
      : null;

  const accessInterviewHref =
    nextLessonIsInterview && nextFlatLesson && !isInterviewLikeLesson(activeLesson)
      ? `${lessonHref(nextFlatLesson.id)}/entretien`
      : null;

  const showAccessQuizButton = Boolean(accessQuizHref && nextLessonIsQuiz && !isQuizLikeLesson(activeLesson));
  const showAccessInterviewButton = Boolean(
    accessInterviewHref && nextLessonIsInterview && !isInterviewLikeLesson(activeLesson),
  );
  const chapterNextAllowed = Boolean(
    nextLesson &&
      !showAccessQuizButton &&
      !showAccessInterviewButton &&
      (!isQuizLikeLesson(activeLesson) || quizDoneForActiveLesson) &&
      (!isInterviewLikeLesson(activeLesson) || interviewDoneForActiveLesson),
  );

  useEffect(() => {
    const bump = () => setQuizNavTick((n) => n + 1);
    window.addEventListener("focus", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("focus", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  const gateTestKey = useMemo(() => {
    const ids = new Set<string>();
    for (const module of modules) {
      for (const gate of gatingQuizzes(module.lessons)) ids.add(gate.testId);
    }
    return [...ids].join(",");
  }, [modules]);

  useEffect(() => {
    const ids = gateTestKey ? gateTestKey.split(",") : [];
    const local: Record<string, number> = {};
    if (typeof window !== "undefined") {
      for (const id of ids) {
        const score = Number(sessionStorage.getItem(quizScoreStorageKey(id)));
        if (Number.isFinite(score)) local[id] = score;
      }
    }
    setQuizScores(local);
    if (!ids.length) {
      setQuizScoresReady(true);
      return;
    }
    let ignore = false;
    setQuizScoresReady(false);
    fetch(`/api/quiz/best?testIds=${ids.join(",")}`, { credentials: "include" })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (ignore || !response.ok || !payload?.scores || typeof payload.scores !== "object") return;
        setQuizScores((prev) => {
          const next = { ...prev };
          for (const [id, score] of Object.entries(payload.scores as Record<string, number>)) {
            const value = Number(score);
            if (Number.isFinite(value)) next[id] = Math.max(next[id] ?? 0, Math.round(value));
          }
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!ignore) setQuizScoresReady(true);
      });
    return () => {
      ignore = true;
    };
  }, [gateTestKey]);

  const lessonLock = (lessonId: string): { message: string; quizLessonId?: string } | null => {
    if (preview) return null;
    const completedAt: Record<string, number> = {};
    for (const [id, value] of Object.entries(leafCompletedAt)) {
      const ms = Date.parse(value);
      if (Number.isFinite(ms)) completedAt[id] = ms;
    }
    const enrolledMs = typeof enrolledAt === "string" ? Date.parse(enrolledAt) : Number.NaN;
    const schedule = scheduleLockForLesson(modules, lessonId, {
      now: Date.now(),
      ready: scheduleReady,
      enrolledAt: enrolledAt === undefined ? undefined : Number.isFinite(enrolledMs) ? enrolledMs : null,
      completedAt,
      isDone: (id) => progressMap[id]?.state === "completed",
    });
    if (schedule) return { message: schedule };
    const gate = unmetGateForLesson(modules, lessonId, quizScores, quizScoresReady || !gateTestKey);
    return gate ? { message: moduleGateMessage(gate), quizLessonId: gate.lessonId } : null;
  };
  const nextGate = nextLesson ? lessonLock(nextLesson.id) : nextFlatLesson ? lessonLock(nextFlatLesson.id) : null;
  const showChapterNextButton = chapterNextAllowed && !nextGate;
  const openContinueHref = nextFlatLesson && !lessonLock(nextFlatLesson.id) ? lessonHref(nextFlatLesson.id) : undefined;
  const openedModuleName = (() => {
    if (!activeLesson.gateNextModule) return "";
    const index = modules.findIndex((module) => (module.lessons ?? []).some((lesson) => lesson.id === activeLesson.id));
    const nextModule = index >= 0 ? modules[index + 1] : undefined;
    if (!nextModule || readModuleOpenRule(nextModule.openRule).mode !== "immediate") return "";
    return nextModule.title?.trim() || "";
  })();

  const handleQuizCompletedForNav = (testId: string, score?: number) => {
    try {
      sessionStorage.setItem(`lms:quiz-done:${testId}`, "1");
      if (typeof score === "number" && !Number.isNaN(score)) {
        sessionStorage.setItem(quizScoreStorageKey(testId), String(Math.round(score)));
      }
    } catch {
      /* ignore */
    }
    if (typeof score === "number" && !Number.isNaN(score)) {
      setQuizScores((prev) => ({ ...prev, [testId]: Math.max(prev[testId] ?? 0, Math.round(score)) }));
      setQuizScoresReady(true);
    }
    setQuizNavTick((n) => n + 1);
  };

  const rawContent = (activeLesson as any).content || (activeLesson as any).description || '';

  useEffect(() => {
    setTestStarted(false);
    setTestQuestions([]);
    setTestFlowMeta({ title: "", minScore: 70 });
    setGameOpen(false);
  }, [activeLesson.id]);

  const standaloneGameDocument = useMemo(
    () => extractStandaloneHtmlDocument(rawContent),
    [rawContent],
  );
  const isScormLesson = activeLesson.kind === "scorm" || isScormMediaUrl(videoSrc);
  const isInteractiveGame =
    !isScormLesson &&
    (activeLesson.type === "interactive_game" ||
      isHtmlGameUrl(videoSrc) ||
      Boolean(standaloneGameDocument));
  const gameFrameSrc =
    isInteractiveGame && videoSrc && (activeLesson.type === "interactive_game" || isHtmlGameUrl(videoSrc))
      ? toInteractiveGameFrameSrc(videoSrc)
      : undefined;

  useEffect(() => {
    if (!gameOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = gameFrameRef.current;
    frame?.requestFullscreen?.().catch(() => undefined);
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setGameOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGameOpen(false);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement === frame) {
        document.exitFullscreen?.().catch(() => undefined);
      }
    };
  }, [gameOpen]);

  const { normalizedVideoSrc, sanitizedContent } = useMemo(() => {
    let cleanedContent = isInteractiveGame ? rawContent : hydrateStoredVideos(rawContent);
    const dedicatedUrl = isInteractiveGame ? null : videoSrc ?? null;
    const normalized = normalizeVideoUrl(dedicatedUrl);

    // Le lecteur du haut existe déjà : on retire seulement le doublon de CETTE url.
    if (normalized && extractYouTubeId(normalized)) {
      cleanedContent = stripYoutubeLinkFromContent(cleanedContent, dedicatedUrl ?? normalized);
      cleanedContent = stripYoutubeEmbedsFromHtml(cleanedContent);
    }

    return {
      normalizedVideoSrc: normalized,
      sanitizedContent: cleanedContent,
    };
  }, [videoSrc, rawContent, isInteractiveGame]);

  // Déterminer si le contenu est vidéo/audio ou textuel
  const hasMedia = normalizedVideoSrc && (
    normalizedVideoSrc.startsWith('http://') ||
    normalizedVideoSrc.startsWith('https://') ||
    normalizedVideoSrc.includes('.mp4') ||
    normalizedVideoSrc.includes('.webm') ||
    normalizedVideoSrc.includes('.mov') ||
    normalizedVideoSrc.includes('.mp3') ||
    normalizedVideoSrc.includes('.wav') ||
    normalizedVideoSrc.includes('.ogg') ||
    normalizedVideoSrc.includes('.m4a')
  );

  const isMediaContent = Boolean(
    normalizedVideoSrc &&
      ((activeLesson.type === 'video' && hasMedia) ||
        normalizedVideoSrc.includes('.mp4') ||
        normalizedVideoSrc.includes('.webm') ||
        normalizedVideoSrc.includes('.mov') ||
        normalizedVideoSrc.includes('.mp3') ||
        normalizedVideoSrc.includes('.wav') ||
        normalizedVideoSrc.includes('.ogg') ||
        normalizedVideoSrc.includes('.m4a') ||
        normalizedVideoSrc.includes('youtube.com')),
  );

  /** Lecteur YouTube en haut : le HTML du chapitre ne doit plus réserver de hauteur pour un doublon. */
  const hideYoutubeEmbedDupesInBody =
    isMediaContent &&
    Boolean(normalizedVideoSrc) &&
    /youtube\.com|youtu\.be|youtube-nocookie/i.test(String(normalizedVideoSrc));

  const hasTextContent = useMemo(() => {
    const raw = String(sanitizedContent ?? "").trim();
    if (!raw) return false;
    const withoutTags = raw
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return withoutTags.length > 0;
  }, [sanitizedContent]);

  const showBeyondFlashCta = beyondFlashCards.length > 0;
  const flashReview = useMemo<ByoundCardsReview | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(`flash-review-${courseId}-${String(activeLesson.id)}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        known?: number;
        unknown?: number;
        results?: Array<{ cardId?: string; known?: boolean }>;
      };
      const known = Math.max(0, Number(parsed.known ?? 0));
      const unknown = Math.max(0, Number(parsed.unknown ?? 0));
      const results = (parsed.results ?? [])
        .map((row) => ({ cardId: String(row.cardId ?? ""), known: Boolean(row.known) }))
        .filter((row) => row.cardId);
      if (known + unknown === 0 && results.length === 0) return null;
      return { known, results };
    } catch {
      return null;
    }
  }, [activeLesson.id, beyondFlashStorageEpoch, courseId, isBeyondFlashOpen]);

  const cardsPrompt = showBeyondFlashCta ? (
    <ByoundCardsPrompt
      cardIds={beyondFlashCards.map((card) => card.id)}
      reviewed={flashReview}
      onStart={() => setIsBeyondFlashOpen(true)}
    />
  ) : null;

  const isHtmlContent = useMemo(() => /<\/?[a-z][\s\S]*>/i.test(sanitizedContent ?? ""), [sanitizedContent]);

  useEffect(() => {
    const { body } = document;
    if (!body) return;
    const previousOverflow = body.style.overflow;
    if (focusMode) {
      body.style.overflow = 'hidden';
    } else {
      body.style.overflow = previousOverflow || '';
    }
    return () => {
      body.style.overflow = previousOverflow || '';
    };
  }, [focusMode]);

  const toggleOutlineGroup = (key: string) => {
    setExpandedOutlineGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderOutlineLessonLink = (moduleLesson: LearnerLesson) => {
    const isActive = moduleLesson.id === activeLesson.id;
    const isSubchapter = moduleLesson.kind === "subchapter";
    const lessonQuizId = extractLinkedQuizTestId(moduleLesson as any);
    const isQuizOutline = moduleLesson.kind === "quiz" || Boolean(lessonQuizId) || moduleLesson.type === "quiz";
    const isInterviewOutline = isInterviewLikeLesson(moduleLesson);
    const isResourceOutline =
      moduleLesson.kind === "resource" || Boolean((moduleLesson as { resource_id?: string }).resource_id);
    const isAtelierOutline = moduleLesson.kind === "case_study" && workshopMode(moduleLesson.workshop) === "atelier";
    const isGameOutline =
      moduleLesson.type === "interactive_game" || /jeu\s+interactif/i.test(moduleLesson.title || "");
    const lessonHrefForItem = isInterviewOutline
      ? `${lessonHref(moduleLesson.id)}/entretien`
      : lessonHref(moduleLesson.id);
    const lessonRaw = String((moduleLesson as any).content || (moduleLesson as any).description || "");
    const hasVideoHint =
      moduleLesson.type === "video" ||
      Boolean(extractYouTubeId(lessonRaw)) ||
      /\.(mp4|webm|mov)\b/i.test(lessonRaw);
    const LessonIcon = isQuizOutline
      ? Trophy
      : isInterviewOutline
        ? MessageCircle
        : isAtelierOutline
          ? NotebookPen
          : isGameOutline
            ? Gamepad2
            : isResourceOutline
              ? Library
              : (moduleLesson as any).kind === "test" || moduleLesson.type === "test"
                ? ClipboardCheck
                : hasVideoHint
                  ? PlayCircle
                  : FileText;
    const isTestLesson = (moduleLesson as any).kind === "test" || moduleLesson.type === "test";

    const outlineLock = lessonLock(moduleLesson.id);
    return (
      <li key={moduleLesson.id}>
        <Link
          href={outlineLock ? lessonHref(activeLesson.id) : lessonHrefForItem}
          prefetch={!outlineLock}
          aria-disabled={outlineLock || undefined}
          title={outlineLock ? outlineLock.message : undefined}
          onClick={(event) => {
            if (outlineLock) event.preventDefault();
          }}
          className={cn(
            "relative block rounded-2xl border border-transparent py-3 text-sm transition-colors",
            isJessica ? "text-slate-600 hover:text-slate-900" : "text-white/75 hover:text-white",
            (isSubchapter || isQuizOutline || isInterviewOutline || isResourceOutline)
              ? cn(
                  "pl-9 pr-4 before:absolute before:left-4 before:top-3 before:bottom-3 before:w-px",
                  isJessica ? "before:bg-slate-200" : "before:bg-white/10",
                )
              : "px-4",
            isActive &&
              (isJessica
                ? "border-l-2 border-[#C6A664] bg-slate-50 pl-3 text-slate-900"
                : "border-l-2 border-purple-500 border-white/10 bg-white/10 pl-3 text-white"),
          )}
        >
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "mt-0.5 flex flex-shrink-0 items-center justify-center rounded-lg",
                isQuizOutline
                  ? isJessica
                    ? "h-7 w-7 bg-[#C6A664] text-white shadow-sm"
                    : "h-7 w-7 bg-gradient-to-br from-blue-400 via-purple-500 to-fuchsia-500 text-white shadow-sm"
                  : isInterviewOutline
                    ? isJessica
                      ? "h-7 w-7 bg-[#B8860B] text-white shadow-sm"
                      : "h-7 w-7 bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 text-white shadow-sm"
                    : isResourceOutline
                      ? isJessica
                        ? "h-7 w-7 bg-[#2A9D8F] text-white shadow-sm"
                        : "h-7 w-7 bg-gradient-to-br from-teal-500 via-emerald-500 to-cyan-500 text-white shadow-sm"
                      : isAtelierOutline
                        ? "h-7 w-7 bg-[#EEEBFF] text-[#4B3BD1] shadow-sm"
                        : isGameOutline
                          ? "h-7 w-7 bg-[#1e2130] text-[#c9c2ff] shadow-sm"
                          : cn(
                          isJessica ? "h-4 w-4 text-slate-500" : "h-4 w-4 text-white/70",
                          isSubchapter && (isJessica ? "text-slate-400" : "text-white/45"),
                        ),
                isActive &&
                  !isQuizOutline &&
                  !isInterviewOutline &&
                  !isResourceOutline &&
                  (isJessica ? "text-[#2F2A25]" : "text-white"),
                isTestLesson && !isQuizOutline && "text-sky-400",
              )}
            >
              <LessonIcon
                className={cn(
                  "h-3.5 w-3.5",
                  (isSubchapter || isQuizOutline || isInterviewOutline || isResourceOutline || isAtelierOutline || isGameOutline) && "h-3 w-3",
                )}
                aria-hidden="true"
              />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "block leading-tight",
                    (isQuizOutline || isInterviewOutline || isResourceOutline) &&
                      (isJessica
                        ? "rounded-lg bg-white px-2 py-1 font-bold text-slate-900 ring-1 ring-slate-200"
                        : "rounded-lg bg-slate-900/50 px-2 py-1 font-bold text-white ring-1 ring-white/10"),
                    !isQuizOutline && !isInterviewOutline && !isResourceOutline &&
                      (isJessica ? "font-medium text-slate-800" : "font-medium text-white"),
                    isActive &&
                      !isQuizOutline &&
                      !isInterviewOutline &&
                      !isResourceOutline &&
                      (isJessica
                        ? "font-bold text-[#B8860B]"
                        : "bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text font-bold text-transparent"),
                    isActive &&
                      isQuizOutline &&
                      (isJessica
                        ? "font-bold text-[#B8860B] ring-1 ring-[#C6A664]/30"
                        : "bg-gradient-to-r from-blue-400 via-purple-500 to-fuchsia-500 bg-clip-text font-bold text-transparent ring-1 ring-white/20"),
                    isActive &&
                      isInterviewOutline &&
                      (isJessica
                        ? "font-bold text-[#B8860B] ring-1 ring-[#C6A664]/30"
                        : "bg-gradient-to-r from-violet-400 via-purple-500 to-fuchsia-500 bg-clip-text font-bold text-transparent ring-1 ring-white/20"),
                    isActive &&
                      isResourceOutline &&
                      (isJessica
                        ? "font-bold text-[#2A9D8F] ring-1 ring-[#2A9D8F]/30"
                        : "bg-gradient-to-r from-teal-400 via-emerald-500 to-cyan-500 bg-clip-text font-bold text-transparent ring-1 ring-white/20"),
                  )}
                >
                  {moduleLesson.title}
                </span>
                {isQuizOutline ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                      isJessica
                        ? "border-[#C6A664]/40 bg-[#C6A664]/15 text-[#8B4513]"
                        : "border-indigo-300/40 bg-indigo-500/10 text-indigo-100",
                    )}
                  >
                    Quiz
                  </span>
                ) : null}
                {isInterviewOutline ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                      isJessica
                        ? "border-[#B8860B]/40 bg-[#B8860B]/15 text-[#8B4513]"
                        : "border-violet-300/40 bg-violet-500/10 text-violet-100",
                    )}
                  >
                    Entretien
                  </span>
                ) : null}
                {isResourceOutline ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                      isJessica
                        ? "border-[#2A9D8F]/40 bg-[#2A9D8F]/15 text-[#1F5F57]"
                        : "border-teal-300/40 bg-teal-500/10 text-teal-100",
                    )}
                  >
                    Ressource
                  </span>
                ) : null}
                {isAtelierOutline ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                      isJessica
                        ? "border-[#6E5BFF]/40 bg-[#EEEBFF] text-[#4B3BD1]"
                        : "border-violet-300/40 bg-violet-500/10 text-violet-100",
                    )}
                  >
                    Atelier
                  </span>
                ) : null}
                {isGameOutline ? (
                  <span className="inline-flex items-center rounded-full border border-[#c9c2ff]/40 bg-[#1e2130] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c9c2ff]">
                    Jeu
                  </span>
                ) : null}
                {isTestLesson ? (
                  <span className="inline-flex items-center rounded-full border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-100">
                    Évaluation
                  </span>
                ) : null}
              </div>
              <span className={cn("text-xs", isJessica ? "text-slate-500" : "text-white/55")}>
                {moduleLesson.duration}
              </span>
            </div>
          </div>
        </Link>
      </li>
    );
  };

  const renderOutline = () => (
    <div
      className={cn(
        "space-y-5 font-['SF_Pro_Display',_sans-serif]",
        isJessica ? "text-slate-900" : "text-white",
      )}
    >
      {orgBranding.logoUrl || orgBranding.name ? (
        <div className="flex flex-col items-center gap-2 border-b border-white/10 pb-4">
          {orgBranding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={orgBranding.logoUrl}
              alt={orgBranding.name || "Organisation"}
              className="h-12 w-12 rounded-2xl object-contain"
            />
          ) : (
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl text-xs font-bold",
                isJessica ? "bg-slate-100 text-slate-700" : "bg-white/10 text-white/80",
              )}
            >
              {(orgBranding.name || "OR").slice(0, 2).toUpperCase()}
            </div>
          )}
          {orgBranding.name ? (
            <p
              className={cn(
                "truncate text-center text-sm font-semibold",
                isJessica ? "text-[#2F2A25]" : "text-white",
              )}
            >
              {orgBranding.name}
            </p>
          ) : null}
          <p className={cn("text-[10px] tracking-[0.08em]", isJessica ? "text-slate-400" : "text-white/40")}>
            Powered by Byound
          </p>
        </div>
      ) : null}
      <div>
        <p className={cn("text-xs uppercase tracking-[0.3em]", isJessica ? "text-slate-500" : "text-white/70")}>
          Sommaire
        </p>
        <h2 className={cn("text-lg font-semibold md:text-2xl", isJessica && "text-[#2F2A25]")}>{detail.title}</h2>
        <p className={cn("mt-1 text-xs", isJessica ? "text-slate-500" : "text-white/70")}>
          Naviguez librement entre les chapitres
        </p>
      </div>
      <div className="space-y-4">
        {modules.map((module) => {
          const isModuleActive = module.id === activeModule?.id;
          const groups = groupLessonsForOutline(module.lessons ?? []);
          return (
            <div
              key={module.id}
              className={cn(
                "space-y-2 rounded-2xl border p-3 transition",
                isJessica
                  ? "border-slate-200 bg-white text-slate-900"
                  : "border-white/10 bg-white/[0.03] text-white backdrop-blur-md",
                isModuleActive && (isJessica ? "border-[#C6A664]/50 shadow-sm" : "border-white/20 shadow-sm"),
              )}
            >
              <div className="mb-4">
                <div
                  className={
                    isJessica
                      ? "text-base font-bold text-[#2F2A25]"
                      : "text-base font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent"
                  }
                >
                  {module.title}
                </div>
                <div
                  className={cn(
                    "mt-1 flex items-center justify-between text-xs uppercase tracking-wide",
                    isJessica ? "text-slate-500" : "text-white/70",
                  )}
                >
                  <span>Chapitres</span>
                  <span>{module.length}</span>
                </div>
              </div>
              <div className="space-y-2">
                {groups.map((group) => {
                  const hasChildren = group.items.length > 0;
                  const isExpanded = expandedOutlineGroups.has(group.key);
                  const chapterLesson = group.chapter;
                  const groupHasActive =
                    chapterLesson?.id === activeLesson.id ||
                    group.items.some((i) => i.id === activeLesson.id);

                  if (!hasChildren && chapterLesson) {
                    return renderOutlineLessonLink(chapterLesson);
                  }

                  const headerTitle =
                    chapterLesson?.title?.trim() ||
                    group.items[0]?.title?.trim() ||
                    "Chapitre";

                  return (
                    <div
                      key={group.key}
                      className={cn(
                        "overflow-hidden rounded-2xl border",
                        isJessica
                          ? "border-slate-200 bg-slate-50/80"
                          : "border-white/10 bg-white/[0.04]",
                        groupHasActive && (isJessica ? "border-[#C6A664]/45" : "border-white/20"),
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleOutlineGroup(group.key)}
                        className={cn(
                          "flex w-full items-center gap-2 px-3 py-3 text-left text-sm font-semibold transition",
                          isJessica
                            ? "text-slate-900 hover:bg-slate-100"
                            : "text-white hover:bg-white/[0.06]",
                        )}
                        aria-expanded={isExpanded}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 transition-transform",
                            isJessica ? "text-slate-500" : "text-white/60",
                            !isExpanded && "-rotate-90",
                          )}
                          aria-hidden
                        />
                        <span className="flex-1 leading-tight">{headerTitle}</span>
                        {hasChildren ? (
                          <span
                            className={cn(
                              "text-[10px] font-medium uppercase tracking-wider",
                              isJessica ? "text-slate-400" : "text-white/45",
                            )}
                          >
                            {group.items.length}
                          </span>
                        ) : null}
                      </button>
                      {isExpanded ? (
                        <ul
                          className={cn(
                            "space-y-1 border-t px-1 pb-2 pt-1",
                            isJessica ? "border-slate-200" : "border-white/10",
                          )}
                        >
                          {chapterLesson && chapterLesson.kind === "chapter"
                            ? renderOutlineLessonLink(chapterLesson)
                            : null}
                          {group.items.map((item) => renderOutlineLessonLink(item))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div
          className={cn(
            "rounded-2xl border p-4",
            isJessica
              ? "border-slate-200 bg-white"
              : "border-white/10 bg-white/[0.03] backdrop-blur-md",
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p
                className={cn(
                  "text-xs font-semibold uppercase tracking-[0.32em]",
                  isJessica ? "text-[#8B4513]/70" : "text-white/60",
                )}
              >
                Validation de la formation
              </p>
              <p className={cn("mt-1 text-sm", isJessica ? "text-[#2F2A25]" : "text-white/80")}>
                Obtenez votre badge en validant la formation.
              </p>
            </div>
            {badgeConfig?.label ? (
              <div className="flex flex-col items-end gap-1">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <CircleCheck className="h-4 w-4" />
                  {String(badgeConfig.label)}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">À obtenir</div>
              </div>
            ) : (
              <div className="text-xs text-white/50">Aucun badge</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderNeuroToggle = (variant: "light" | "glass" | "jessica") => (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-4 py-2 shadow-sm",
        variant === "glass"
          ? "border-white/20 bg-white/10 text-white backdrop-blur-md"
          : variant === "jessica"
            ? "border-slate-200 bg-white text-slate-900"
            : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <div className="flex flex-col">
        <span
          className={cn(
            "text-xs font-semibold uppercase tracking-[0.3em]",
            variant === "glass" ? "text-white/90" : variant === "jessica" ? "text-slate-700" : "text-slate-500",
          )}
        >
          Mode neuro-adapté
        </span>
        <span
          className={cn(
            "text-[11px]",
            variant === "glass" ? "text-white/65" : variant === "jessica" ? "text-slate-500" : "text-slate-400",
          )}
        >
          DYS / Accessibilité
        </span>
      </div>
      <Switch
        checked={isDyslexiaMode}
        onCheckedChange={(checked) => {
          if (checked !== isDyslexiaMode) {
            toggleDyslexiaMode();
            if (!checked) {
              setShowLearningStrategyModal(false);
              setFocusMode(false);
            }
          }
        }}
        aria-label="Activer le mode neuro-adapté"
      />
    </div>
  );

  const neuroToggle = renderNeuroToggle("light");

  const goReaderPrev = () => {
    const prev = reader.flat[reader.position - 1];
    if (prev) router.push(prev.href);
  };
  const goReaderNext = () => {
    const currentId = String(activeLesson.id ?? "");
    if (!preview && courseId && currentId) {
      markLeafDone(courseId, currentId);
      setProgressMap((prev) => ({ ...prev, [currentId]: { state: "completed", percent: 100 } }));
      setLeafCompletedAt((prev) => (prev[currentId] ? prev : { ...prev, [currentId]: new Date().toISOString() }));
      void fetch("/api/learning/leaf-completion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ courseId, leafId: currentId, leafTitle: activeLesson.title }),
      });
    }
    const nextInPart = reader.current?.items[reader.localIndex + 1];
    const partIndex = reader.parts.findIndex((part) => part.id === reader.current?.id);
    const nextPart = reader.parts[partIndex + 1];
    router.push(nextInPart?.href ?? nextPart?.items[0]?.href ?? cardHref);
  };
  const readerNextLabel = reader.current && reader.localIndex < (reader.current.items.length - 1) ? "Suivant" : "Terminer";
  const readingHeading = stripLessonNumber(activeLesson.title);
  const readingDuration = String(activeLesson.duration || "3 min").replace(/\s+/g, " ").trim();

  const renderLayout = (isFocus: boolean) => {
    const activeLock = lessonLock(String(activeLesson.id));
    if (activeLock) {
      return (
        <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col items-start justify-center gap-4 px-6 text-slate-900">
          <p className="text-sm font-semibold text-slate-500">Module fermé</p>
          <p className="text-2xl font-black tracking-tight">{activeLock.message}</p>
          {activeLock.quizLessonId ? (
            <Link href={lessonHref(activeLock.quizLessonId)} className="rounded-full bg-[#2A1F6E] px-5 py-3 text-sm font-semibold text-white">
              Revenir au quiz
            </Link>
          ) : null}
          <Link href={cardHref} className="text-sm font-semibold text-slate-600">
            Retour au parcours
          </Link>
        </div>
      );
    }
    const neo = !isJessica;
    const showDesktopOutline = !isFocus && !outlineCollapsed && !neo;

    return (
      <>
      {neo ? null : <style jsx global>{`
        @keyframes lessonFadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .lesson-fade-in {
          animation: lessonFadeIn 240ms ease-out;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .apprenant-sidebar:not(.apprenant-sidebar--jessica),
        .apprenant-sidebar:not(.apprenant-sidebar--jessica) * {
          color: white;
        }
        .apprenant-sidebar--jessica,
        .apprenant-sidebar--jessica * {
          color: inherit;
        }

        /* Pro reading: tight spacing + contrast */
        .prose {
          color: #0f172a !important;
          font-weight: 300 !important;
        }
        .prose p {
          margin-top: 0.25rem !important;
          margin-bottom: 0.25rem !important;
          color: #0f172a !important;
          opacity: 1 !important;
          font-weight: 300 !important;
        }
        .prose li,
        .prose strong {
          color: #0f172a !important;
          opacity: 1 !important;
        }
        .prose strong {
          font-weight: 600 !important;
        }
        .prose h1,
        .prose h2,
        .prose h3,
        .prose h4 {
          color: #0f172a !important;
          font-weight: 700 !important;
        }
        .prose table {
          border: 1px solid rgba(15, 23, 42, 0.12) !important;
          border-collapse: collapse !important;
        }
        .prose td,
        .prose th {
          border: 1px solid rgba(15, 23, 42, 0.08) !important;
          color: #0f172a !important;
        }
        .prose dt {
          margin-bottom: 0px !important;
          font-weight: 700 !important;
        }
        .prose dd {
          margin-top: 0px !important;
          margin-bottom: 0.5rem !important;
        }
        .prose blockquote {
          margin-top: 0.5rem !important;
          margin-bottom: 0.5rem !important;
        }
        .prose .bg-red-50,
        .prose .bg-green-50 {
          border-radius: 1rem !important;
        }
        /* Filet si un embed CMS / rehypeRaw échappe encore au strip (évite le grand blanc sous la vidéo du haut) */
        .lesson-body-dedupe-youtube .prose iframe,
        .lesson-body-dedupe-youtube .prose embed,
        .lesson-body-dedupe-youtube .prose object {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
          max-height: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          border: 0 !important;
          overflow: hidden !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
        .lesson-body-dedupe-youtube .prose div[style*="padding-bottom"][style*="56.25"] {
          display: none !important;
          min-height: 0 !important;
          height: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
      `}</style>}
      {neo ? null : <div className="flex items-center justify-between gap-3 lg:hidden">
        <Button
          variant="outline"
          className="flex-1 rounded-2xl border-slate-200 bg-white text-slate-900 shadow-sm hover:bg-slate-50"
          onClick={() => setShowMobileOutline(true)}
        >
          Sommaire du cours
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => toggleDyslexiaMode()}
          className={cn(
            "rounded-2xl border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.25em] shadow-sm",
            isDyslexiaMode
              ? "border-blue-500/40 bg-blue-500/15 text-blue-700"
              : "border-slate-200 bg-white text-slate-600",
          )}
          aria-pressed={isDyslexiaMode}
        >
          Neuro
        </Button>
      </div>}

      <div
        className={cn(
          "flex flex-col font-['SF_Pro_Display',_sans-serif] transition-[gap] duration-300 ease-in-out lg:flex-row lg:items-stretch",
          showDesktopOutline ? "gap-6 lg:gap-6" : "gap-6 lg:gap-3",
        )}
      >
        <aside
          className={cn(
            "relative order-1 rounded-3xl border shadow-sm lg:order-1",
            isJessica
              ? "border-slate-200/90 bg-white text-slate-900 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.12)]"
              : "border-slate-200 bg-[#0F111A] text-white backdrop-blur-xl",
            isFocus || neo ? "hidden" : "hidden lg:flex lg:flex-col",
            !isJessica &&
              "before:content-[''] before:absolute before:top-0 before:left-0 before:w-full before:h-40 before:bg-gradient-to-b before:from-red-600/30 before:via-red-600/5 before:to-transparent before:pointer-events-none after:content-[''] after:absolute after:bottom-0 after:right-0 after:h-64 after:w-64 after:bg-red-500/10 after:blur-[80px] after:pointer-events-none",
            "shrink-0 overflow-hidden transition-[width,min-width,max-width,padding,opacity] duration-300 ease-in-out",
            showDesktopOutline
              ? "p-5 opacity-100 lg:min-w-[260px] lg:max-w-[360px] lg:w-[min(360px,32vw)]"
              : "p-2 opacity-100 lg:min-w-[3.5rem] lg:max-w-[3.5rem] lg:w-14",
            !isFocus && !showDesktopOutline && "lg:border-slate-200",
          )}
        >
          <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-soft-light [background-image:radial-gradient(rgba(255,255,255,0.10)_1px,transparent_1px)] [background-size:3px_3px]" />
          <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2">
            {!isFocus ? (
              <div
                className={cn(
                  "flex w-full shrink-0",
                  showDesktopOutline ? "justify-between gap-2 pr-0 pt-0" : "flex-col items-center gap-2 pt-1",
                )}
              >
                {orgBranding.logoUrl && !showDesktopOutline ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={orgBranding.logoUrl}
                    alt={orgBranding.name || "Organisation"}
                    className="h-9 w-9 rounded-xl object-contain"
                  />
                ) : null}
                <button
                  type="button"
                  aria-expanded={showDesktopOutline}
                  aria-label={showDesktopOutline ? "Rétracter le sommaire" : "Déployer le sommaire"}
                  onClick={() => setOutlineCollapsed((v) => !v)}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition",
                    isJessica
                      ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      : "border-white/20 bg-white/10 text-white hover:bg-white/18",
                    showDesktopOutline && "ml-auto",
                  )}
                >
                  {showDesktopOutline ? (
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                  ) : (
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  )}
                </button>
              </div>
            ) : null}
            <div
              className={cn(
                "apprenant-sidebar scrollbar-hide min-h-0 flex-1 scroll-smooth overflow-y-auto",
                isJessica && "apprenant-sidebar--jessica",
                !showDesktopOutline && "hidden lg:hidden",
              )}
            >
              {renderOutline()}
            </div>
          </div>
        </aside>

        <section
          className={cn(
            neo
              ? "min-w-0"
              : "relative order-2 min-w-0 flex-1 space-y-8 rounded-3xl border border-slate-200 !bg-white p-4 shadow-sm sm:p-6 lg:order-2",
            !neo && "transition-[max-width,margin] duration-300 ease-in-out",
            !neo && (showDesktopOutline ? "lg:max-w-[calc(100vw-min(360px,32vw)-3rem)]" : "lg:max-w-none"),
            !neo && isFocus && "ring-1 ring-slate-900/10",
          )}
        >
          {neo ? null : <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-[#E50914] via-purple-600 to-pink-500" />}
          {neo ? null : <div className="flex w-full max-w-6xl flex-col items-start gap-3 pl-1 text-left apprenant-force-text text-slate-500 sm:pl-2 lg:pl-11">
            <div className="flex w-full items-center justify-between gap-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-slate-500">
                {activeModule ? "Module" : detail.tags && detail.tags.length > 0 ? detail.tags.join(" • ") : "Formation"}
              </p>
              <Button
                type="button"
                onClick={handleReturnToOverview}
                variant="ghost"
                size="sm"
                className="h-8 shrink-0 gap-1.5 self-center rounded-full border border-slate-200 bg-white px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-700 shadow-sm hover:bg-slate-50"
                aria-label="Retour à la présentation"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Retour
              </Button>
              <Button type="button" onClick={() => setNotesOpen(true)} variant="ghost" size="sm" className="h-8 shrink-0 rounded-full border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
                Mes notes
              </Button>
            </div>
            <h2 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">{activeLesson.title}</h2>
            {activeModule && activeModule.title !== activeLesson.title ? (
              <p className="text-sm font-medium text-slate-600">{activeModule.title}</p>
            ) : null}
            <p className="flex items-center gap-2 text-sm text-slate-600">
              <Clock className="h-4 w-4 text-slate-600" />
              {activeLesson.duration}
            </p>
          </div>}

          {neo ? null : <div className="flex w-full max-w-6xl flex-wrap items-start justify-start gap-3 pl-1 sm:pl-2 lg:pl-11">
            {previousLesson ? (
              <Link
                href={lessonHref(previousLesson.id)}
                prefetch={true}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
              >
                Chapitre précédent
              </Link>
            ) : null}
            {showAccessQuizButton && accessQuizHref ? (
              <Link
                href={accessQuizHref}
                prefetch={true}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
              >
                Accéder au Quiz
                <SquareArrowOutUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            ) : null}
            {showAccessInterviewButton && accessInterviewHref ? (
              <Link
                href={accessInterviewHref}
                prefetch={true}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] shadow-sm transition-colors",
                  isJessica
                    ? "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                    : "border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100",
                )}
              >
                Accéder à l&apos;entretien
                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            ) : null}
            {nextGate ? <p className="w-full text-sm font-medium text-slate-600">{nextGate.message}</p> : null}
            {showChapterNextButton && nextLesson ? (
              <Link
                href={lessonHref(nextLesson.id)}
                prefetch={true}
                className={cn(
                  "inline-flex items-center justify-center rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-sm transition-colors",
                  isJessica
                    ? "border-[#C6A664] bg-[#C6A664] hover:bg-[#B8860B]"
                    : "border-slate-900 bg-slate-900 hover:bg-slate-800",
                )}
              >
                Chapitre suivant
              </Link>
            ) : null}
          </div>}

          {isScormLesson ? (
            <ScormPlayer
              courseId={courseId}
              title={activeLesson.title || "Module SCORM"}
              launchPath={launchPathFromScormMedia(videoSrc)}
            />
          ) : null}

          {!isAtelierLesson && isInteractiveGame ? (
            <GameIntroCard
              lessonTitle={activeLesson.title}
              chapterTitle={activeModule?.title}
              durationLabel={activeLesson.duration}
              meta={activeLesson.game}
              blockId={String(activeLesson.id)}
              laterHref={openContinueHref ?? null}
              onStart={() => setGameOpen(true)}
            />
          ) : null}

          {isInteractiveGame && gameOpen && mounted
            ? createPortal(
                <div ref={gameFrameRef} className="fixed inset-0 z-[200] bg-black">
                  {gameFrameSrc ? (
                    <GameBlockPlayer
                      src={gameFrameSrc}
                      title={activeLesson.title || "Jeu interactif"}
                      blockId={String(activeLesson.id)}
                      courseId={courseId}
                      lessonId={String(activeLesson.id)}
                      fill
                    />
                  ) : (
                    <iframe
                      srcDoc={standaloneGameDocument ?? undefined}
                      title={activeLesson.title || "Jeu interactif"}
                      className="h-full w-full border-0"
                      sandbox="allow-scripts allow-forms allow-popups allow-modals allow-pointer-lock"
                      allow="fullscreen"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setGameOpen(false)}
                    className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white ring-1 ring-white/20 backdrop-blur hover:bg-black"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                    Quitter
                  </button>
                </div>,
                document.body,
              )
            : null}

          {!isAtelierLesson && isMediaContent && normalizedVideoSrc ? (
            <div className={neo ? "lesson-reader__video" : "relative mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-black transition"}>
              {normalizedVideoSrc &&
              (normalizedVideoSrc.includes('.mp3') ||
                normalizedVideoSrc.includes('.wav') ||
                normalizedVideoSrc.includes('.ogg') ||
                normalizedVideoSrc.includes('.m4a')) ? (
                <div className={neo ? "lesson-reader__audio" : "flex aspect-video w-full flex-col items-center justify-center gap-4 bg-slate-50 p-8"}>
                  <div className="w-full max-w-md">
                    <audio controls className="w-full">
                      <source src={normalizedVideoSrc} type="audio/mpeg" />
                      <source src={normalizedVideoSrc} type="audio/wav" />
                      <source src={normalizedVideoSrc} type="audio/ogg" />
                      Votre navigateur ne supporte pas l'élément audio.
                    </audio>
                  </div>
                  <p className="text-sm text-slate-600">Contenu audio</p>
                </div>
                ) : neo ? (
                normalizedVideoSrc && (normalizedVideoSrc.startsWith("http://") || normalizedVideoSrc.startsWith("https://")) ? (
                  <>
                    <iframe
                      src={normalizedVideoSrc}
                      className="border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title="Vidéo du cours"
                    />
                    {extractYouTubeId(normalizedVideoSrc) ? (
                      <a
                        className="lesson-reader__video-link"
                        href={`https://www.youtube.com/watch?v=${extractYouTubeId(normalizedVideoSrc)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ouvrir sur YouTube
                      </a>
                    ) : null}
                  </>
                ) : (
                  <video controls playsInline>
                    <source src={normalizedVideoSrc ?? undefined} type="video/mp4" />
                    <source src={normalizedVideoSrc ?? undefined} type="video/webm" />
                    <source src={normalizedVideoSrc ?? undefined} type="video/quicktime" />
                    Votre navigateur ne supporte pas la lecture vidéo.
                  </video>
                )
              ) : (
                <div className="relative aspect-video w-full overflow-hidden">
                  {normalizedVideoSrc && (normalizedVideoSrc.startsWith('http://') || normalizedVideoSrc.startsWith('https://')) ? (
                    <iframe
                      src={normalizedVideoSrc}
                      className="absolute inset-0 h-full w-full rounded-3xl border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title="Vidéo du cours"
                    />
                  ) : (
                    <video controls playsInline className="aspect-video w-full rounded-3xl">
                      <source src={normalizedVideoSrc ?? undefined} type="video/mp4" />
                      <source src={normalizedVideoSrc ?? undefined} type="video/webm" />
                      <source src={normalizedVideoSrc ?? undefined} type="video/quicktime" />
                      <source src={normalizedVideoSrc ?? undefined} type="video/x-m4v" />
                      Votre navigateur ne supporte pas la lecture vidéo.
                      {normalizedVideoSrc && (
                        <p className="mt-4 text-center text-slate-500">
                          <a
                            href={normalizedVideoSrc}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-600 underline"
                          >
                            Cliquez ici pour ouvrir la vidéo
                          </a>
                        </p>
                      )}
                    </video>
                  )}
                </div>
              )}
            </div>
          ) : null}

          {isAtelierLesson && activeLesson.workshop ? (
            <WorkshopLearnerView
              key={String(activeLesson.id)}
              courseId={courseId}
              blockId={String(activeLesson.id)}
              workshop={activeLesson.workshop}
              title={activeLesson.title}
              duration={activeLesson.duration}
              continueHref={nextLesson && !nextGate ? lessonHref(nextLesson.id) : null}
              preview={preview}
            />
          ) : isExperientialInterviewLesson ? (
            <div className="apprenant-studio-light">
              {interviewDoneForActiveLesson ? (
                <div className="mx-auto w-full max-w-3xl space-y-6 rounded-3xl border border-emerald-200 bg-emerald-50/80 p-8 text-slate-900">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-emerald-800">
                    Entretien terminé
                  </p>
                  <h3 className="text-xl font-bold text-slate-900">Bilan enregistré</h3>
                  <p className="text-sm leading-relaxed text-slate-700">
                    Vous avez complété l&apos;entretien expérientiel. Poursuivez la formation pour la suite du
                    parcours.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {nextLesson && !nextGate ? (
                      <Button asChild className="rounded-full bg-slate-900 text-white hover:bg-slate-800">
                        <Link href={lessonHref(nextLesson.id)}>Chapitre suivant</Link>
                      </Button>
                    ) : null}
                    {nextGate ? <p className="w-full text-sm font-medium text-slate-700">{nextGate.message}</p> : null}
                    <Button asChild variant="outline" className="rounded-full border-slate-300 text-slate-800">
                      <Link href={entretienHref}>Revoir le bilan</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <InterviewLessonCard
                  entretienHref={entretienHref}
                  chapterTitle={activeLesson.title || undefined}
                />
              )}
            </div>
          ) : isTestFlow ? (
            !testStarted ? (
            <div className="lesson-reader__quiz-launch">
              <p className="lesson-reader__quiz-kicker">{isQuizLesson ? "Quiz" : "Évaluation"}</p>
              <h3>
                {isQuizLesson ? "Vérifiez ce que vous retenez." : "Mesurez votre compréhension."}
              </h3>
              <p>
                {isQuizLesson
                  ? "Quelques questions, une seule passe. Pas de piège — seulement ce module."
                  : "Une évaluation courte pour ancrer ce que vous venez de voir. Score à la fin."}
              </p>
              <Button
                onClick={async () => {
                  setIsLoadingTest(true);
                  try {
                    const testId =
                      linkedQuizTestId ||
                      (isTestLessonKind ? activeLesson.id.replace(/^test-/, "") : "");
                    if (!testId) {
                      throw new Error("Quiz introuvable");
                    }
                    const response = await fetch(`/api/tests/${testId}`);
                    if (!response.ok) {
                      throw new Error("Impossible de charger le test");
                    }
                    const data = await response.json();
                    const test = data.test;

                    if (test && test.questions && Array.isArray(test.questions)) {
                      setTestQuestions(test.questions);
                      const sm = test?.scoring?.score_minimum ?? test?.scoring?.scoreMinimum;
                      const gateFloor = activeLesson.gateNextModule ? activeLesson.gateMinPercent ?? 80 : null;
                      setTestFlowMeta({
                        title: String(test.title ?? activeLesson.title ?? "Quiz"),
                        minScore:
                          gateFloor ??
                          (typeof sm === "number" && !Number.isNaN(sm) ? Math.min(100, Math.max(0, sm)) : 70),
                      });
                      setTestStarted(true);
                    } else {
                      throw new Error("Aucune question trouvée dans ce test");
                    }
                  } catch (error) {
                    console.error("Erreur lors du chargement du test:", error);
                    alert("Erreur lors du chargement du test. Veuillez réessayer.");
                  } finally {
                    setIsLoadingTest(false);
                  }
                }}
                disabled={isLoadingTest}
                className="lesson-reader__quiz-cta h-[52px] rounded-full bg-white px-7 text-base font-bold tracking-tight text-[#09090b] hover:bg-zinc-100 hover:text-[#09090b]"
              >
                {isLoadingTest ? "Chargement…" : "Démarrer"}
              </Button>
            </div>
            ) : (
            <div className={neo ? "lesson-reader__quiz" : "space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"}>
                <TestFlowInline
                  testId={linkedQuizTestId || activeLesson.id.replace(/^test-/, "")}
                  title={testFlowMeta.title || activeLesson.title}
                  minScorePercent={testFlowMeta.minScore}
                  questions={testQuestions}
                  chapterLabel={activeModule?.title || ""}
                  courseId={courseId}
                  lessonId={String(activeLesson.id)}
                  continueHref={openContinueHref}
                  blocksNextModule={Boolean(activeLesson.gateNextModule)}
                  openedModuleName={openedModuleName}
                  onClose={() => setTestStarted(false)}
                  onQuizCompleted={handleQuizCompletedForNav}
                />
            </div>
            )
          ) : isResourceLesson && embeddedResourceId ? (
            <EmbeddedLessonResource
              resourceId={embeddedResourceId}
              title={activeLesson.title}
            />
          ) : hasTextContent && !isInteractiveGame ? (
            <LessonSmartAssist
              hideAssistantPanel={isFocus}
              courseId={courseId}
              lessonId={activeLesson.id}
              courseTitle={courseTitle}
              lessonTitle={activeLesson.title}
              afterContent={cardsPrompt}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeLesson.id}
                  initial={{ opacity: 0, filter: "blur(20px)", scale: 0.98 }}
                  animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
                  exit={{ opacity: 0, filter: "blur(20px)", scale: 1.02 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    neo ? "lesson-reader__prose" : "mx-auto w-full max-w-4xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm",
                    hideYoutubeEmbedDupesInBody && "lesson-body-dedupe-youtube",
                  )}
                >
                  <div className="space-y-4">
                    {neo ? null : <h3 className="text-[30px] font-semibold leading-tight text-slate-900">Contenu du chapitre</h3>}
                    {isHtmlContent ? (
                      neo ? (
                        <div data-dyslexia-content="true" className="lesson-reader__prose">
                          <ReadingContent html={prepareReadingHtml(sanitizedContent, readingHeading)} />
                        </div>
                      ) : (
                      <div
                        data-dyslexia-content="true"
                        className="text-slate-900 font-['SF_Pro_Display',_sans-serif] prose prose-slate max-w-none prose-headings:mt-4 prose-headings:mb-2 prose-p:my-1 prose-table:border prose-p:!text-slate-900 prose-li:!text-slate-900 prose-strong:!text-slate-900 prose-th:!text-slate-900 prose-td:!text-slate-900 [&_p]:!text-slate-900 [&_p]:opacity-100"
                        style={{
                          isolation: "isolate",
                          whiteSpace: "pre-wrap",
                        }}
                        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                      />
                      )
                    ) : (
                      <div
                        data-dyslexia-content="true"
                        className={neo ? "lesson-reader__prose" : "text-slate-900 font-['SF_Pro_Display',_sans-serif] prose prose-slate max-w-none prose-headings:mt-4 prose-headings:mb-2 prose-p:my-1 prose-table:border prose-p:!text-slate-900 prose-li:!text-slate-900 prose-strong:!text-slate-900 prose-th:!text-slate-900 prose-td:!text-slate-900 [&_p]:!text-slate-900 [&_p]:opacity-100"}
                        style={neo ? undefined : {
                          isolation: "isolate",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        <ReactMarkdown
                          rehypePlugins={[rehypeRaw, rehypeKatex]}
                          remarkPlugins={[remarkGfm, remarkMath]}
                          components={neo ? {
                            h1: ({ children }: { children?: ReactNode }) => {
                              const text = stripLessonNumber(String(children ?? "")).toLowerCase();
                              if (text === readingHeading.toLowerCase()) return null;
                              return <h2>{children}</h2>;
                            },
                            h2: ({ children }: { children?: ReactNode }) => {
                              const split = splitSectionTitle(readingNodeText(children));
                              return (
                                <h2 className="lesson-section-title">
                                  {split.number ? <span className="lesson-section-title__num">{split.number}</span> : null}
                                  <span>{split.title}</span>
                                </h2>
                              );
                            },
                            h3: ({ children }: { children?: ReactNode }) => {
                              const split = splitSectionTitle(readingNodeText(children));
                              return (
                                <h2 className="lesson-section-title">
                                  {split.number ? <span className="lesson-section-title__num">{split.number}</span> : null}
                                  <span>{split.title}</span>
                                </h2>
                              );
                            },
                            p: (props: { children?: ReactNode }) => <p {...props} />,
                            strong: (props: { children?: ReactNode }) => <strong {...props} />,
                            li: (props: { children?: ReactNode }) => <li {...props} />,
                            blockquote: ({ children }: { children?: ReactNode }) => (
                              <aside className="lesson-reader__callout">
                                <span className="lesson-reader__callout-icon" aria-hidden>💡</span>
                                <div>
                                  <p className="lesson-reader__callout-label">À retenir</p>
                                  {children}
                                </div>
                              </aside>
                            ),
                          } : {
                            h1: (props: { children?: ReactNode }) => <h1 {...props} className="font-bold text-slate-900 tracking-tight mb-4" />,
                            h2: (props: { children?: ReactNode }) => <h2 {...props} className="font-bold text-slate-900 tracking-tight mb-3" />,
                            h3: (props: { children?: ReactNode }) => <h3 {...props} className="font-bold text-slate-900 mb-3" />,
                            p: (props: { children?: ReactNode }) => <p {...props} className="font-light text-slate-900 opacity-100 leading-relaxed mb-2" />,
                            strong: (props: { children?: ReactNode }) => <strong {...props} className="font-semibold text-slate-900" />,
                            li: (props: { children?: ReactNode }) => <li {...props} className="text-slate-900 opacity-100" />,
                          }}
                        >
                          {sanitizedContent}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </LessonSmartAssist>
          ) : !isMediaContent && !isInteractiveGame ? (
            <LessonSmartAssist
              hideAssistantPanel={isFocus}
              courseId={courseId}
              lessonId={activeLesson.id}
              courseTitle={courseTitle}
              lessonTitle={activeLesson.title}
              afterContent={cardsPrompt}
            >
              <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-slate-500">
                  <p className="text-base text-slate-700">Ce chapitre sera disponible prochainement.</p>
                  <span className="text-xs uppercase tracking-wide">Contenu en préparation</span>
                </div>
              </div>
            </LessonSmartAssist>
          ) : isInteractiveGame || (isMediaContent && normalizedVideoSrc) ? null : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 text-center text-slate-600">
              <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Cone className="h-6 w-6 text-amber-500" aria-hidden="true" />
              </div>
              <p className="text-base font-semibold text-slate-900">🚧 Chapitre en cours de finalisation</p>
              <p className="max-w-md px-6 text-sm text-slate-600">
                Nos équipes peaufinent le contenu pour vous offrir la meilleure expérience possible. Revenez très vite !
              </p>
            </div>
          )}

          {isInteractiveGame || (isMediaContent && !hasTextContent) ? cardsPrompt : null}

          {neo ? null : <div className="flex w-full max-w-5xl flex-wrap items-start justify-start gap-3 pl-1 sm:pl-2 lg:pl-11">
            {previousLesson ? (
              <Link
                href={lessonHref(previousLesson.id)}
                prefetch={true}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
              >
                Chapitre précédent
              </Link>
            ) : null}
            {showAccessQuizButton && accessQuizHref ? (
              <Link
                href={accessQuizHref}
                prefetch={true}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
              >
                Accéder au Quiz
                <SquareArrowOutUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            ) : null}
            {showAccessInterviewButton && accessInterviewHref ? (
              <Link
                href={accessInterviewHref}
                prefetch={true}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] shadow-sm transition-colors",
                  isJessica
                    ? "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                    : "border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100",
                )}
              >
                Accéder à l&apos;entretien
                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            ) : null}
            {nextGate ? <p className="w-full text-sm font-medium text-slate-600">{nextGate.message}</p> : null}
            {showChapterNextButton && nextLesson ? (
              <Link
                href={lessonHref(nextLesson.id)}
                prefetch={true}
                className={cn(
                  "inline-flex items-center justify-center rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-sm transition-colors",
                  isJessica
                    ? "border-[#C6A664] bg-[#C6A664] hover:bg-[#B8860B]"
                    : "border-slate-900 bg-slate-900 hover:bg-slate-800",
                )}
              >
                Chapitre suivant
              </Link>
            ) : null}
          </div>}
          {neo ? null : <div className="hidden justify-end lg:flex">
            {neuroToggle}
          </div>}

        </section>

      </div>

      <Dialog open={showCertificationOverlay} onOpenChange={setShowCertificationOverlay}>
        <DialogContent className="max-w-5xl rounded-3xl border border-white/10 bg-slate-950/80 p-0 text-white backdrop-blur-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={badgeSubmitted ? "submitted" : "form"}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="p-6"
            >
              <div className="mb-5">
                <div className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">
                  Certification & Open Badge
                </div>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight">
                  {badgeConfig?.label ? `Passer la certification · ${badgeConfig.label}` : "Passer la certification"}
                </h3>
                <p className="mt-1 text-sm text-white/70">
                  Déposez votre preuve. Notre équipe (et Byound AI) la vérifie avant attribution.
                </p>
              </div>
              {linkedOpenBadges.length > 0 ? (
                <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-sm text-white/80">Ce badge vous est proposé à la fin de la formation.</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {linkedOpenBadges.map((badge) => (
                      <li key={badge.id}>
                        <Link href={`/dashboard/apprenant/open-badges/${badge.id}`} className="text-[#C4B5FD] underline">
                          {badge.name}{badge.level ? ` · Niveau ${badge.level}` : ""}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {badgeSubmitted ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] text-xl">
                    ★
                  </div>
                  <div className="text-lg font-semibold">Félicitations !</div>
                  <div className="mt-1 text-sm text-white/70">
                    Votre preuve est en cours d&apos;analyse par Byound AI.
                  </div>
                </div>
              ) : !badgeConfig ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white/80">
                  Aucun badge actif n&apos;est configuré pour cette formation.
                </div>
              ) : badgeConfig?.evaluation_type === "case_study" ? (
                <div className="space-y-4">
                  <CaseStudyWorkspace
                    value={badgeDraft.caseStudy}
                    onChange={(next) => setBadgeDraft((p) => ({ ...p, caseStudy: next }))}
                    storageKey={`beyond:case-draft:${courseId}:${String(badgeConfig?.id ?? "")}`}
                    prompt={String(badgeConfig?.case_prompt ?? "").trim() || null}
                    expectedProofs={
                      Array.isArray((badgeConfig as any)?.modalities?.expected_proofs)
                        ? ((badgeConfig as any).modalities.expected_proofs as unknown[])
                            .map((x) => String(x ?? "").trim())
                            .filter(Boolean)
                        : []
                    }
                    onSubmitToAi={async ({ text, expectedProofs }) => {
                      if (!text.trim()) return;
                      setCaseAiLoading(true);
                      try {
                        const res = await fetch("/api/ai/analyze-case-study", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            text,
                            expectedProofs,
                            courseTitle,
                            badgeTitle: String(badgeConfig?.label ?? "").trim() || undefined,
                          }),
                        });
                        const json = await res.json().catch(() => null);
                        if (!res.ok) throw new Error(String(json?.error ?? `Erreur IA (${res.status})`));
                        const analysis = String(json?.analysis ?? "").trim();
                        if (analysis) {
                          setCaseAiAnalysis(analysis);
                          toast.success("Analyse Byound AI prête");
                        } else {
                          toast.error("Analyse vide");
                        }
                      } catch (e) {
                        toast.error("Analyse impossible", { description: e instanceof Error ? e.message : "Erreur" });
                      } finally {
                        setCaseAiLoading(false);
                      }
                    }}
                  />

                  {caseAiAnalysis ? (
                    <div className="rounded-2xl border border-white/10 bg-black/30 p-5 text-left text-sm text-white/90 whitespace-pre-wrap">
                      <div className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">
                        Byound AI — première analyse
                      </div>
                      <div className="mt-3">{caseAiAnalysis}</div>
                    </div>
                  ) : null}

                  {caseAiLoading ? (
                    <div className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">
                      Byound AI analyse…
                    </div>
                  ) : null}
                </div>
              ) : badgeConfig?.evaluation_type === "audio_ia" ||
                badgeConfig?.evaluation_type === "audio_interview" ||
                badgeConfig?.evaluation_type === "audio_presentation" ||
                badgeConfig?.evaluation_type === "audio_negotiation" ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-red-600/15 ring-1 ring-red-500/30 shadow-[0_0_40px_rgba(239,68,68,0.25)] animate-pulse" />
                  <div className="text-lg font-semibold">Audio (IA)</div>
                  {badgeConfig?.audio_scenario ? (
                    <div className="mx-auto mt-4 max-w-2xl rounded-xl border border-white/10 bg-black/30 p-4 text-left text-sm text-white/90 whitespace-pre-wrap">
                      {String(badgeConfig.audio_scenario)}
                    </div>
                  ) : null}
                  <div className="mt-2 text-sm text-white/70">
                    Mode prototype : décrivez vos réponses, puis soumettez pour validation.
                  </div>
                  <textarea
                    value={badgeDraft.audioNotes}
                    onChange={(e) => setBadgeDraft((p) => ({ ...p, audioNotes: e.target.value }))}
                    className="mt-5 h-[180px] w-full max-w-2xl resize-none rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-white/90 outline-none"
                    placeholder="Notes / transcription / points clés…"
                  />
                </div>
              ) : badgeConfig?.evaluation_type === "video_presentation" ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left">
                    <div className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">Consigne</div>
                    <p className="mt-2 text-sm text-white/80">
                      Visionnez ou enregistrez votre présentation, puis déposez vos notes ou le lien complémentaire.
                    </p>
                    {badgeConfig?.video_presentation_url ? (
                      <a
                        href={String(badgeConfig.video_presentation_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex text-sm font-semibold text-sky-300 underline"
                      >
                        Lien / ressource fournie par le formateur
                      </a>
                    ) : null}
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-white p-5 text-slate-900">
                    <div className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Enregistrement intégré</div>
                    <div className="mt-3 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="relative h-32 w-48 overflow-hidden rounded-xl border border-slate-200 bg-black">
                          <video ref={liveVideoRef} className="h-full w-full object-cover" autoPlay muted playsInline />
                          {pitchRecording ? (
                            <span className="absolute left-2 top-2 inline-flex items-center rounded-full bg-red-600 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-white">
                              Rec
                            </span>
                          ) : null}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-slate-900">Caméra</div>
                          <div className="mt-1 text-sm text-slate-600">
                            Enregistrez votre pitch, puis relisez/visionnez avant d’envoyer.
                          </div>
                        </div>
                      </div>
                      {pitchPreviewUrl ? (
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
                          <video src={pitchPreviewUrl} className="h-56 w-full object-cover" controls playsInline />
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          disabled={pitchUploading}
                          className={cn(
                            "rounded-full text-white",
                            pitchRecording ? "bg-slate-950 hover:bg-slate-900" : "bg-red-600 hover:bg-red-500",
                          )}
                          onClick={async () => {
                            if (pitchRecording) {
                              recorderRef.current?.stop();
                              setPitchRecording(false);
                              try {
                                if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
                              } catch {
                                // ignore
                              }
                              return;
                            }
                            try {
                              recordedChunksRef.current = [];
                              const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                              streamRef.current = stream;
                              if (liveVideoRef.current) {
                                liveVideoRef.current.srcObject = stream;
                              }
                              const recorder = new MediaRecorder(stream);
                              recorderRef.current = recorder;
                              recorder.ondataavailable = (e) => {
                                if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
                              };
                              recorder.onstop = async () => {
                                const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || "video/webm" });
                                const url = URL.createObjectURL(blob);
                                setPitchPreviewUrl(url);
                                setPitchUploading(true);
                                try {
                                  const fd = new FormData();
                                  fd.append("file", new File([blob], `pitch-${Date.now()}.webm`, { type: blob.type }));
                                  fd.append("bucket", "Public");
                                  fd.append("folder", "pitches");
                                  const res = await fetch("/api/upload-video", { method: "POST", body: fd });
                                  const json = await res.json().catch(() => null);
                                  if (!res.ok) throw new Error(String(json?.error ?? `Upload impossible (${res.status})`));
                                  const uploaded = String(json?.url ?? "").trim();
                                  if (uploaded) {
                                    setPitchUploadedUrl(uploaded);
                                    toast.success("Pitch uploadé");
                                  } else {
                                    toast.error("URL vidéo manquante après upload");
                                  }
                                } catch (e) {
                                  toast.error("Upload impossible", { description: e instanceof Error ? e.message : "Erreur" });
                                } finally {
                                  setPitchUploading(false);
                                }
                              };
                              recorder.start(250);
                              setPitchRecording(true);
                            } catch (e) {
                              toast.error("Caméra indisponible", { description: e instanceof Error ? e.message : "Erreur" });
                            }
                          }}
                        >
                          {pitchRecording ? "Stop" : "Record"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => {
                            if (pitchPreviewUrl) URL.revokeObjectURL(pitchPreviewUrl);
                            setPitchPreviewUrl(null);
                            setPitchUploadedUrl(null);
                          }}
                        >
                          Réinitialiser
                        </Button>
                      </div>
                      <p className="text-xs text-slate-500">
                        {pitchUploadedUrl ? "Vidéo prête — elle sera soumise avec votre validation." : pitchUploading ? "Upload en cours…" : "Enregistrez puis validez."}
                      </p>
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Notes (optionnel)</div>
                        <textarea
                          value={badgeDraft.videoNotes}
                          onChange={(e) => setBadgeDraft((p) => ({ ...p, videoNotes: e.target.value }))}
                          className="mt-3 h-[160px] w-full resize-none rounded-xl border border-slate-200 p-4 text-sm outline-none"
                          placeholder="Résumé rapide de votre pitch…"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : badgeConfig?.evaluation_type === "technical_deliverable" || badgeConfig?.evaluation_type === "file_upload" ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left text-sm text-white/80">
                    <div className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">Livrable attendu</div>
                    <p className="mt-2">
                      Déposez le lien vers votre maquette / export JSON / archive, ou décrivez où se trouve le fichier.
                    </p>
                    {badgeConfig?.technical_deliverable_url ? (
                      <p className="mt-3 text-xs text-white/60">
                        Modèle / consigne :{" "}
                        <a href={String(badgeConfig.technical_deliverable_url)} className="text-sky-300 underline" target="_blank" rel="noreferrer">
                          ressource formateur
                        </a>
                      </p>
                    ) : null}
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-white p-5 text-slate-900">
                    <div className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Votre livrable</div>
                    <textarea
                      value={badgeDraft.deliverableNotes}
                      onChange={(e) => setBadgeDraft((p) => ({ ...p, deliverableNotes: e.target.value }))}
                      className="mt-3 h-[280px] w-full resize-none rounded-xl border border-slate-200 p-4 text-sm outline-none"
                      placeholder="URL du fichier, lien Figma, ou description du dépôt…"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                  <div className="text-sm text-white/80">QCM configuré. Cliquez pour ouvrir le quiz.</div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href={
                        badgeConfig?.quiz_test_id
                          ? `/quiz?testId=${encodeURIComponent(String(badgeConfig.quiz_test_id))}`
                          : "#"
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2 text-sm font-semibold text-black transition hover:bg-white/90"
                    >
                      Ouvrir le QCM
                    </a>
                    <div className="text-xs text-white/60 flex items-center">Timer : 15 min (prototype)</div>
                  </div>
                </div>
              )}

              {!badgeSubmitted && badgeConfig ? (
                <div className="mt-6 flex items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowCertificationOverlay(false)}
                    className="rounded-full border border-white/15 text-white/80 hover:bg-white/10"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="button"
                    disabled={badgeSubmitting}
                    onClick={async () => {
                      setBadgeSubmitting(true);
                      try {
                        const evaluationType = String(badgeConfig?.evaluation_type || "qcm");
                        const data =
                          evaluationType === "case_study"
                            ? { answer: badgeDraft.caseStudy }
                            : evaluationType === "audio_ia" ||
                                evaluationType === "audio_interview" ||
                                evaluationType === "audio_presentation" ||
                                evaluationType === "audio_negotiation"
                              ? { notes: badgeDraft.audioNotes }
                              : evaluationType === "video_presentation"
                                ? { notes: badgeDraft.videoNotes, video_url: pitchUploadedUrl ?? badgeConfig?.video_presentation_url }
                                : evaluationType === "technical_deliverable" || evaluationType === "file_upload"
                                  ? { notes: badgeDraft.deliverableNotes, resource_url: badgeConfig?.technical_deliverable_url }
                                  : { quiz_test_id: badgeConfig?.quiz_test_id };

                        const res = await fetch("/api/earner/certification/submit", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            courseId,
                            badgeId: badgeConfig?.id,
                            evaluationType,
                            data,
                          }),
                        });
                        const json = await res.json();
                        if (!res.ok) throw new Error(json?.error || "Soumission impossible");
                        await fireConfetti();
                        setBadgeSubmitted(true);
                      } catch (e) {
                        toast.error("Soumission impossible", {
                          description: e instanceof Error ? e.message : "Erreur inconnue",
                        });
                      } finally {
                        setBadgeSubmitting(false);
                      }
                    }}
                    className="rounded-full bg-gradient-to-r from-[#D4AF37] to-[#B8860B] px-5 py-2 text-sm font-semibold text-black shadow-[0_20px_60px_-35px_rgba(212,175,55,0.55)] hover:opacity-95"
                  >
                    {badgeSubmitting ? "Soumission…" : "Soumettre pour validation"}
                  </Button>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </DialogContent>
      </Dialog>

      {neo ? null : <Dialog open={showMobileOutline} onOpenChange={setShowMobileOutline}>
        <DialogContent
          className={cn(
            "max-h-[min(85vh,640px)] max-w-md overflow-y-auto rounded-3xl border shadow-[0_25px_80px_-20px_rgba(0,0,0,0.15)]",
            isJessica
              ? "border-slate-200 bg-white text-slate-900 [&_[data-slot=dialog-close]]:text-slate-600 [&_[data-slot=dialog-close]]:ring-offset-white"
              : "border-white/20 bg-slate-950/55 text-white shadow-[0_25px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl backdrop-saturate-150 [&_[data-slot=dialog-close]]:text-white [&_[data-slot=dialog-close]]:opacity-90 [&_[data-slot=dialog-close]]:hover:opacity-100 [&_[data-slot=dialog-close]]:ring-offset-slate-950",
          )}
        >
          <DialogTitle className="sr-only">Consignes</DialogTitle>
          <DialogDescription className="sr-only">
            Informations et actions liées à la leçon
          </DialogDescription>
          <DialogHeader>
            <DialogTitle
              className={cn(
                "text-xs font-semibold uppercase tracking-[0.35em]",
                isJessica ? "text-[#B8860B]" : "text-white/80",
              )}
            >
              Sommaire
            </DialogTitle>
          </DialogHeader>
          <div className="mb-4 flex justify-end">
            {renderNeuroToggle(isJessica ? "jessica" : "glass")}
          </div>
          {renderOutline()}
        </DialogContent>
      </Dialog>}

      {mounted && isBeyondFlashOpen
        ? createPortal(
            <FlashcardPlayer
              cards={beyondFlashCards}
              onClose={() => {
                setIsBeyondFlashOpen(false);
                setBeyondFlashStorageEpoch((value) => value + 1);
              }}
              trackingContext={{
                courseId,
                scopeId: String(activeLesson.id),
              }}
            />,
            document.body,
          )
        : null}

      <LearningStrategyModal
        isOpen={showLearningStrategyModal}
        onClose={() => setShowLearningStrategyModal(false)}
        onFocusModeChange={setFocusMode}
      />
      <ReadingNotesPanel
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        courseId={courseId}
        courseTitle={courseTitle || detail.title}
        playBase={lessonBaseHref ?? cardHref}
        chapters={modules.map((module, index) => ({
          id: module.id,
          number: index + 1,
          title: module.title,
          lessons: (module.lessons ?? []).map((lesson) => ({ id: lesson.id, title: lesson.title })),
        }))}
        currentLessonId={activeLesson.id}
        onJump={(note) => {
          const key = note.chapterLocalId || note.lessonId;
          if (key !== activeLesson.id) return false;
          const found = revealReadingAnchor(document, note.anchor);
          if (!found) toast.message("Ce passage a été modifié depuis votre note");
          return true;
        }}
      />

      {!neo && mounted &&
        createPortal(
          <div
            className={cn(
              "fixed bottom-24 left-4 z-40 flex flex-col items-stretch gap-2 sm:left-6 lg:bottom-28 lg:left-8",
              isTestFlow && testStarted && "opacity-40 hover:opacity-100",
            )}
          >
            <button
              type="button"
              onClick={() => toggleDyslexiaMode()}
              aria-label={isDyslexiaMode ? "Désactiver le mode neuro-adapté" : "Activer le mode neuro-adapté"}
              aria-pressed={isDyslexiaMode}
              className={cn(
                "rounded-full border px-2.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                isDyslexiaMode
                  ? "border-blue-500/40 bg-blue-500/15 text-blue-100 hover:bg-blue-500/25 focus-visible:outline-blue-400"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-slate-400",
              )}
            >
              Neuro
            </button>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleOpenLearningStrategy}
                  aria-label="Choisir sa stratégie d’apprentissage"
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 shadow-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                    isJessica
                      ? "border-[#C6A664]/45 bg-[#C6A664] text-white hover:bg-[#B8860B] focus-visible:outline-[#C6A664]"
                      : "border-slate-800 bg-black/90 text-white hover:bg-black focus-visible:outline-white",
                  )}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] sm:inline">Stratégie</span>
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="left"
                align="center"
                className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white shadow-lg"
              >
                Choisir sa stratégie d’apprentissage
              </TooltipContent>
            </Tooltip>
          </div>,
          document.body,
        )}

      {!preview ? (
        <CourseContentFeedbackFab
          courseId={courseId}
          courseTitle={courseTitle || detail.title}
          lessonId={activeLesson.id}
          lessonTitle={activeLesson.title}
          audience="apprenant"
        />
      ) : null}
      </>
    );
  };

  if (!isJessica) {
    const total = Math.max(1, reader.current?.items.length ?? 1);
    return (
      <TooltipProvider>
        <LessonReaderShell
          backHref={cardHref}
          kicker={`Chapitre ${reader.moduleIndex + 1} · ${reader.code}`}
          partTitle={reader.current?.title || stripLessonNumber(activeModule?.title || detail.title)}
          courseTitle={courseTitle || detail.title}
          chapterTitle={stripLessonNumber(activeModule?.title || `Chapitre ${reader.moduleIndex + 1}`)}
          chapterDone={reader.chapterDone}
          chapterTotal={reader.chapterTotal}
          chapterPercent={reader.chapterPercent}
          chip={isAtelierLesson ? "Atelier" : `Sous-chapitre ${reader.localIndex + 1} sur ${total} · ${readingDuration}`}
          heading={readingHeading}
          segments={(reader.current?.items ?? []).map((item) => (item.status === "done" || item.status === "current" ? item.status : "todo"))}
          index={reader.localIndex + 1}
          total={total}
          prevDisabled={reader.position <= 0}
          nextLabel={readerNextLabel}
          onPrev={goReaderPrev}
          onNext={goReaderNext}
          dyslexia={isDyslexiaMode}
          onToggleDyslexia={() => toggleDyslexiaMode()}
          onOpenStrategy={handleOpenLearningStrategy}
          onOpenNotes={() => setNotesOpen(true)}
          parts={reader.parts}
          initialOpenPartId={reader.current?.id ?? null}
        >
          {renderLayout(false)}
        </LessonReaderShell>
      </TooltipProvider>
    );
  }

  if (focusMode) {
    return (
      <TooltipProvider>
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black px-6 py-8">
          <div className="mx-auto max-w-7xl space-y-6">{renderLayout(true)}</div>
        </div>
      </TooltipProvider>
    );
  }

  return <TooltipProvider>{renderLayout(false)}</TooltipProvider>;
}

// Composant inline pour afficher le test dans la leçon
function TestFlowInline({
  testId,
  title,
  minScorePercent,
  questions,
  onClose,
  onQuizCompleted,
  chapterLabel,
  courseId,
  lessonId,
  continueHref,
  blocksNextModule,
  openedModuleName,
}: {
  testId: string;
  title: string;
  minScorePercent?: number;
  questions: any[];
  onClose: () => void;
  onQuizCompleted?: (testId: string, score?: number) => void;
  chapterLabel?: string;
  courseId?: string;
  lessonId?: string;
  continueHref?: string;
  blocksNextModule?: boolean;
  openedModuleName?: string;
}) {
  const [isFullscreen, setIsFullscreen] = useState(() => questions.length > 0);

  // Utiliser useEffect pour masquer la sidebar quand le test est en plein écran
  // DOIT être appelé à chaque render, pas conditionnellement
  useEffect(() => {
    if (!isFullscreen) return;
    
    // Masquer la sidebar
    const sidebarElements = document.querySelectorAll('[class*="sidebar"], aside, [id*="sidebar"]');
    sidebarElements.forEach((el) => {
      (el as HTMLElement).style.display = 'none';
    });
    
    // Ajouter une classe au body pour le style global
    document.body.classList.add('test-fullscreen-mode');
    
    return () => {
      // Restaurer la sidebar quand on quitte le mode plein écran
      sidebarElements.forEach((el) => {
        (el as HTMLElement).style.display = '';
      });
      document.body.classList.remove('test-fullscreen-mode');
    };
  }, [isFullscreen]);

  const convertedQuestions: TestQuestion[] = useMemo(() => normalizeTestQuestions(questions), [questions]);

  useEffect(() => {
    if (questions.length > 0) {
      setIsFullscreen(true);
    }
  }, [questions.length]);

  if (convertedQuestions.length === 0) {
    return (
      <div className="py-12 text-center text-white/60">
        <p>Aucune question disponible pour ce test.</p>
        <Button
          onClick={onClose}
          variant="ghost"
          className="mt-4 rounded-full border border-white/20 text-white/80 hover:bg-white/10"
        >
          Retour
        </Button>
      </div>
    );
  }

  // Mode plein écran focus (comme pomodoro)
  if (isFullscreen) {
    return (
      <div 
        className="fixed inset-0 z-[99999] flex flex-col overflow-y-auto overscroll-contain bg-white"
        style={{ 
          position: 'fixed',
          left: 0, 
          right: 0, 
          top: 0, 
          bottom: 0,
          width: '100vw',
          height: '100dvh',
          margin: 0,
          padding: 0,
          zIndex: 99999,
        }}
      >
        <style jsx global>{`
          /* Masquer la sidebar et autres éléments lors du mode plein écran */
          body.test-fullscreen-mode [class*="sidebar"],
          body.test-fullscreen-mode [id*="sidebar"],
          body.test-fullscreen-mode aside:not(.test-content) {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
          }
          
          /* S'assurer que le contenu principal n'a pas de margin-left */
          body.test-fullscreen-mode main,
          body.test-fullscreen-mode [class*="main"] {
            margin-left: 0 !important;
            padding-left: 0 !important;
          }
        `}</style>
        <div className="test-content min-h-0 w-full flex-1">
          <TestFlow
            slug={testId}
            title={title}
            questions={convertedQuestions}
            summary="Évaluation de votre compréhension du contenu"
            onClose={() => setIsFullscreen(false)}
            fullscreen={true}
            minScorePercent={minScorePercent ?? 70}
            immersive
            className="min-h-full w-full"
            chapterLabel={chapterLabel}
            courseId={courseId}
            lessonId={lessonId}
            continueHref={continueHref}
            blocksNextModule={blocksNextModule}
            openedModuleName={openedModuleName}
            onQuizCompleted={(id, score) => {
              onQuizCompleted?.(id, score);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
      <p className="text-sm text-slate-600">Quiz en pause.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={() => setIsFullscreen(true)} className="rounded-full bg-slate-900 px-5 text-sm font-semibold text-white">
          Reprendre
        </Button>
        <Button type="button" variant="outline" onClick={onClose} className="rounded-full border-slate-300">
          Fermer
        </Button>
      </div>
    </div>
  );
}

