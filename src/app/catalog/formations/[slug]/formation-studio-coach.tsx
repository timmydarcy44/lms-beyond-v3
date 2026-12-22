"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Mic, MoreHorizontal, X } from "lucide-react";
import {
  findCoachPassage,
  formatCoachMaterial,
  looksLikeQuizRequest,
  optionLetter,
  passagesForScope,
  type CoachOpenGrade,
  type CoachOpenQuestion,
  type CoachPassage,
  type CoachQuizQuestion,
  type CoachQuizScope,
} from "@/lib/lms/studio-coach";

export type CoachChatMessage = { role: "assistant" | "user"; content: string; sourceRef?: string };

type Mode = "discuss" | "quiz" | "summarize" | "explain";
type QuizCount = 3 | 5 | 10;

type ClosedResult = { pick: number; correct: boolean };
type OpenResult = { answer: string; grade: CoachOpenGrade; showModel?: boolean };

function useDictation(onText: (value: string) => void) {
  const recRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const Ctor = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
      .SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const piece = Array.from(event.results as ArrayLike<{ 0?: { transcript?: string } }>)
        .map((row) => row[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (piece) onText(piece);
    };
    rec.onend = () => setOn(false);
    recRef.current = rec;
    setSupported(true);
  }, [onText]);
  return {
    supported,
    on,
    toggle: () => {
      if (!recRef.current) return;
      if (on) recRef.current.stop();
      else {
        setOn(true);
        recRef.current.start();
      }
    },
  };
}

function truncate(value: string, max = 42) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function FormationStudioCoach({
  open,
  title,
  chapterTitle,
  chapterNumber,
  chapterProgress,
  firstName: _firstName,
  paused,
  neuro,
  passages,
  chapterId,
  messages,
  draft,
  busy,
  onDraftChange,
  onClose,
  onSend,
  onOpenSource,
}: {
  open: boolean;
  title: string;
  chapterTitle: string;
  chapterNumber: number;
  chapterProgress: string;
  firstName: string | null;
  paused: boolean;
  neuro: boolean;
  passages: CoachPassage[];
  chapterId: string | null;
  messages: CoachChatMessage[];
  draft: string;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onClose: () => void;
  onSend: (text: string, intent?: Mode) => void;
  onOpenSource: (passageId: string) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("discuss");
  const [scope, setScope] = useState<CoachQuizScope>("chapter");
  const [count, setCount] = useState<QuizCount>(5);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quizBusy, setQuizBusy] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [questions, setQuestions] = useState<CoachQuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [closed, setClosed] = useState<Record<number, ClosedResult>>({});
  const [opened, setOpened] = useState<Record<number, OpenResult>>({});
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [openDraft, setOpenDraft] = useState("");
  const [gradeBusy, setGradeBusy] = useState(false);
  const dictation = useDictation((piece) => {
    setOpenDraft((current) => `${current} ${piece}`.trim());
  });

  const readPassages = useMemo(() => passages.filter((row) => row.seen), [passages]);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, busy, questions, index, opened, closed, quizBusy]);

  useEffect(() => {
    if (!readPassages.length && scope === "read") setScope("chapter");
  }, [readPassages.length, scope]);

  const startQuiz = async (nextScope: CoachQuizScope, nextCount: QuizCount) => {
    const pack = passagesForScope(passages, nextScope, chapterId);
    const material = formatCoachMaterial(pack);
    if (material.length < 20) {
      setQuizError("Pas assez de contenu sur ce périmètre pour un quiz.");
      return;
    }
    setMode("quiz");
    setScope(nextScope);
    setCount(nextCount);
    setQuizBusy(true);
    setQuizError("");
    setQuestions([]);
    setIndex(0);
    setClosed({});
    setOpened({});
    setExpanded({});
    setOpenDraft("");
    try {
      const response = await fetch("/api/ai/coach-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseTitle: title,
          material,
          count: nextCount,
          scope: nextScope,
          neuro,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(data?.questions)) {
        setQuizError(String(data?.error ?? "Le quiz n'a pas pu être généré."));
        return;
      }
      setQuestions(data.questions);
    } catch {
      setQuizError("Le quiz n'a pas pu être généré.");
    } finally {
      setQuizBusy(false);
    }
  };

  const gradeOpen = async (question: CoachOpenQuestion, answer: string) => {
    setGradeBusy(true);
    try {
      const response = await fetch("/api/ai/coach-quiz/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.question,
          expectedPoints: question.expectedPoints,
          answer,
          sourceRef: question.sourceRef,
        }),
      });
      const data = (await response.json().catch(() => null)) as CoachOpenGrade | null;
      if (!data) return;
      if (data.offTopic) {
        setOpened((current) => {
          const copy = { ...current };
          delete copy[index];
          return copy;
        });
        setOpenDraft(answer);
        setQuizError(data.relance || "Reformule avec tes mots, sans te presser.");
        return;
      }
      setQuizError("");
      setOpened((current) => ({ ...current, [index]: { answer, grade: data } }));
    } finally {
      setGradeBusy(false);
    }
  };

  const current = questions[index] ?? null;
  const done = questions.length > 0 && index >= questions.length;
  const closedStats = questions
    .map((row, i) => (row.type === "closed" ? closed[i] : null))
    .filter(Boolean) as ClosedResult[];
  const openStats = questions
    .map((row, i) => (row.type === "open" ? opened[i]?.grade.verdict : null))
    .filter(Boolean) as CoachOpenGrade["verdict"][];

  const goSource = (ref: string) => {
    const hit = findCoachPassage(ref, passages);
    if (hit) onOpenSource(hit.id);
  };

  if (!open) return null;

  return (
    <div className="formation-studio__sheet" role="dialog" aria-modal="true" aria-label="Coach Byound">
      <button type="button" className="formation-studio__sheet-backdrop" aria-label="Fermer" onClick={onClose} />
      <div className="formation-studio__sheet-panel formation-studio__coach">
        <header className="formation-studio__coach-head">
          <span className="formation-studio__coach-mark" aria-hidden />
          <div>
            <h2>Coach Byound</h2>
            <p className="formation-studio__coach-status">
              <span /> Connaît ce chapitre · prêt à t&apos;aider
            </p>
          </div>
          <button type="button" className="formation-studio__coach-close" aria-label="Fermer" onClick={onClose}>
            <X size={18} strokeWidth={2} />
          </button>
        </header>

        <div className="formation-studio__coach-chapter">
          <span className="formation-studio__coach-chapter-n">{chapterNumber}</span>
          <div>
            <p>{chapterTitle}</p>
            <small>{title}</small>
          </div>
          <b>{chapterProgress}</b>
        </div>

        {paused ? (
          <p className="formation-studio__coach-paused">Le coach revient après ton évaluation.</p>
        ) : (
          <>
            <div className="formation-studio__coach-modes" role="tablist" aria-label="Mode du coach">
              {(
                [
                  ["discuss", "Discuter"],
                  ["quiz", "Quiz-moi"],
                  ["summarize", "Résumer"],
                  ["explain", "Explique simplement"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mode === id}
                  className={mode === id ? "is-on" : undefined}
                  onClick={() => {
                    setMode(id);
                    if (id === "quiz" && !questions.length && !quizBusy) void startQuiz(scope, count);
                    if (id === "summarize") onSend("Peux-tu me faire un résumé de ce que je suis en train de voir ?", "summarize");
                    if (id === "explain") onSend("Explique simplement le point en cours, comme à quelqu'un qui découvre.", "explain");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="formation-studio__coach-thread">
              {messages.map((message, i) => (
                <div
                  key={`${message.role}-${i}`}
                  className={
                    message.role === "user"
                      ? "formation-studio__coach-row formation-studio__coach-row--me"
                      : "formation-studio__coach-row"
                  }
                >
                  {message.role === "assistant" ? <span className="formation-studio__coach-dot" aria-hidden /> : null}
                  <div>
                    <p className="formation-studio__coach-bubble">{message.content}</p>
                    {message.sourceRef ? (
                      <button type="button" className="formation-studio__coach-ref" onClick={() => goSource(message.sourceRef!)}>
                        D&apos;après : {message.sourceRef}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}

              {mode === "quiz" ? (
                <div className="formation-studio__quiz">
                  <p className="formation-studio__coach-bubble">
                    {quizBusy
                      ? "Je prépare un quiz mixte, questions fermées et ouvertes."
                      : questions.length
                        ? `C'est parti : ${questions.length} questions, ouvertes et fermées.`
                        : quizError || "Lance un quiz quand tu veux."}
                  </p>
                  <div className="formation-studio__quiz-scopes">
                    <span>Sur :</span>
                    <button type="button" className={scope === "chapter" ? "is-on" : undefined} onClick={() => void startQuiz("chapter", count)}>
                      Ce chapitre
                    </button>
                    {readPassages.length ? (
                      <button type="button" className={scope === "read" ? "is-on" : undefined} onClick={() => void startQuiz("read", count)}>
                        Ce que j&apos;ai déjà lu
                      </button>
                    ) : null}
                    <button type="button" className={scope === "course" ? "is-on" : undefined} onClick={() => void startQuiz("course", count)}>
                      Toute la formation
                    </button>
                    <div className="formation-studio__quiz-more">
                      <button type="button" aria-label="Nombre de questions" onClick={() => setMenuOpen((v) => !v)}>
                        <MoreHorizontal size={16} />
                      </button>
                      {menuOpen ? (
                        <div role="menu">
                          {([3, 5, 10] as const).map((n) => (
                            <button
                              key={n}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMenuOpen(false);
                                void startQuiz(scope, n);
                              }}
                            >
                              {n} questions
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {questions.map((row, i) => {
                    if (i > index) return null;
                    if (row.type === "closed") {
                      const result = closed[i];
                      const folded = Boolean(result) && expanded[i] !== true;
                      if (folded) {
                        return (
                          <button
                            key={i}
                            type="button"
                            className="formation-studio__qcm-mini"
                            onClick={() => setExpanded((current) => ({ ...current, [i]: true }))}
                          >
                            <span>QCM · {i + 1}/{questions.length}</span>
                            <span>{truncate(row.question)}</span>
                            <strong className={result.correct ? "ok" : "ko"}>
                              {result.correct ? "✓" : "✗"} Réponse {optionLetter(result.pick)}
                            </strong>
                          </button>
                        );
                      }
                      return (
                        <article key={i} className="formation-studio__qcm">
                          <p>
                            QCM · {i + 1}/{questions.length}
                          </p>
                          <h3>{row.question}</h3>
                          <ul>
                            {row.options.map((option, opt) => {
                              const picked = result?.pick === opt;
                              const state = !result ? "" : opt === row.correctIndex ? "ok" : picked ? "ko" : "";
                              return (
                                <li key={option}>
                                  <button
                                    type="button"
                                    className={state}
                                    disabled={Boolean(result)}
                                    onClick={() => {
                                      setClosed((current) => ({
                                        ...current,
                                        [i]: { pick: opt, correct: opt === row.correctIndex },
                                      }));
                                      setExpanded((current) => ({ ...current, [i]: false }));
                                    }}
                                  >
                                    <b>{optionLetter(opt)}</b>
                                    {option}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                          {result ? <p className="formation-studio__qcm-explain">{row.explanation}</p> : null}
                        </article>
                      );
                    }
                    if (i !== index && !opened[i]) return null;
                    const result = opened[i];
                    return (
                      <article key={i} className="formation-studio__openq">
                        <header>
                          <span>
                            QUESTION OUVERTE · {i + 1}/{questions.length}
                          </span>
                          <small>Réponds avec tes mots</small>
                        </header>
                        <h3>{row.question}</h3>
                        <label className="sr-only" htmlFor={`coach-open-${i}`}>
                          Ta réponse à la question ouverte {i + 1}
                        </label>
                        <textarea
                          id={`coach-open-${i}`}
                          value={result ? result.answer : openDraft}
                          placeholder={
                            neuro
                              ? "Commence par : D’après le cours, ce point veut dire que…"
                              : "Écris ta réponse avec tes mots"
                          }
                          rows={5}
                          disabled={Boolean(result) || gradeBusy}
                          onChange={(event) => setOpenDraft(event.target.value)}
                        />
                        <div className="formation-studio__openq-tools">
                          {dictation.supported ? (
                            <button type="button" aria-pressed={dictation.on} onClick={dictation.toggle}>
                              <Mic size={16} />
                              Dictée
                            </button>
                          ) : null}
                          {!result ? (
                            <button
                              type="button"
                              className="is-send"
                              disabled={gradeBusy}
                              onClick={() => void gradeOpen(row, openDraft)}
                            >
                              Envoyer ma réponse
                            </button>
                          ) : null}
                        </div>
                        {result ? (
                          <div className="formation-studio__coach-return" aria-live="polite">
                            <p>RETOUR DU COACH</p>
                            {result.grade.covered.map((item) => (
                              <p key={item} className="ok">
                                ✓ {item}
                              </p>
                            ))}
                            {result.grade.missing.map((item) => (
                              <p key={item} className="miss">
                                ↻ {item}
                              </p>
                            ))}
                            <button type="button" onClick={() => goSource(row.sourceRef)}>
                              Revoir le passage du cours →
                            </button>
                          </div>
                        ) : null}
                        {result?.showModel ? (
                          <details className="formation-studio__model" open>
                            <summary>Réponse modèle</summary>
                            <p>{row.modelAnswer}</p>
                          </details>
                        ) : null}
                      </article>
                    );
                  })}

                  {current?.type === "open" && opened[index] ? (
                    <div className="formation-studio__quiz-actions">
                      <button type="button" onClick={() => setIndex((value) => value + 1)}>
                        Question suivante →
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpened((currentMap) => {
                            const prev = currentMap[index];
                            if (!prev) return currentMap;
                            return { ...currentMap, [index]: { ...prev, showModel: true } };
                          })
                        }
                      >
                        Donne-moi la réponse modèle
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpened((currentMap) => {
                            const copy = { ...currentMap };
                            delete copy[index];
                            return copy;
                          });
                          setOpenDraft("");
                          setQuizError("");
                        }}
                      >
                        Je réessaie
                      </button>
                    </div>
                  ) : null}

                  {current?.type === "closed" && closed[index] && index < questions.length - 1 ? (
                    <div className="formation-studio__quiz-actions">
                      <button type="button" onClick={() => setIndex((value) => value + 1)}>
                        Question suivante →
                      </button>
                    </div>
                  ) : null}

                  {current?.type === "closed" && closed[index] && index === questions.length - 1 ? (
                    <div className="formation-studio__quiz-actions">
                      <button type="button" onClick={() => setIndex(questions.length)}>
                        Voir le récap →
                      </button>
                    </div>
                  ) : null}

                  {done ? (
                    <article className="formation-studio__quiz-recap">
                      <p>
                        {closedStats.filter((row) => row.correct).length}/{closedStats.length} QCM réussis
                      </p>
                      <p>
                        Questions ouvertes : {openStats.filter((row) => row === "mastered").length} maîtrisées ·{" "}
                        {openStats.filter((row) => row === "partial").length} partielles ·{" "}
                        {openStats.filter((row) => row === "review").length} à revoir
                      </p>
                      <ul>
                        {questions
                          .filter((row, i) =>
                            row.type === "closed" ? closed[i] && !closed[i].correct : opened[i]?.grade.verdict !== "mastered",
                          )
                          .map((row) => (
                            <li key={row.question}>
                              <button type="button" onClick={() => goSource(row.sourceRef)}>
                                {row.sourceRef}
                              </button>
                            </li>
                          ))}
                      </ul>
                      <div className="formation-studio__quiz-actions">
                        <button
                          type="button"
                          onClick={() => {
                            const review = questions.filter((row, i) =>
                              row.type === "closed" ? closed[i] && !closed[i].correct : opened[i]?.grade.verdict !== "mastered",
                            );
                            if (review.length) {
                              setQuestions(review);
                              setIndex(0);
                              setClosed({});
                              setOpened({});
                              setOpenDraft("");
                            } else void startQuiz(scope, count);
                          }}
                        >
                          Refaire sur les points à revoir
                        </button>
                        <button type="button" onClick={() => void startQuiz(scope, count)}>
                          Nouveau quiz
                        </button>
                      </div>
                    </article>
                  ) : null}
                </div>
              ) : null}

              {busy || quizBusy || gradeBusy ? (
                <div className="formation-studio__coach-row">
                  <span className="formation-studio__coach-dot" aria-hidden />
                  <p className="formation-studio__coach-bubble formation-studio__coach-bubble--typing" aria-label="Le coach écrit">
                    <span />
                    <span />
                    <span />
                  </p>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>

            <form
              className="formation-studio__coach-composer"
              onSubmit={(event) => {
                event.preventDefault();
                const text = draft.trim();
                if (!text || busy || paused) return;
                if (looksLikeQuizRequest(text)) {
                  onSend(text, "quiz");
                  setMode("quiz");
                  void startQuiz(scope, count);
                  return;
                }
                onSend(text, mode === "discuss" ? "discuss" : mode);
              }}
            >
              <input
                value={draft}
                onChange={(event) => onDraftChange(event.target.value)}
                placeholder="Pose ta question sur ce chapitre…"
                aria-label="Pose ta question sur ce chapitre"
                disabled={busy}
              />
              <button type="submit" aria-label="Envoyer" disabled={busy || !draft.trim()}>
                <ArrowUp size={18} strokeWidth={2.4} />
              </button>
            </form>
            <p className="formation-studio__coach-foot">Le coach s&apos;appuie sur le contenu de ta formation et peut se tromper.</p>
          </>
        )}
      </div>
    </div>
  );
}
