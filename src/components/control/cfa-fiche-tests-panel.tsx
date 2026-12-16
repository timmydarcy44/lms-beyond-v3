"use client";

import { useEffect, useState } from "react";
import { Brain, ClipboardList, Send } from "lucide-react";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import { scorePositionnement } from "@/lib/cfa/positionnement-exam";
import type { EmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { hasAnyTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { AXES_LABELS, IDMC_AXIS_KEYS } from "@/lib/idmc/idmc-display";

const DISC_LABELS: Record<"D" | "I" | "S" | "C", string> = {
  D: "Décisionnel",
  I: "Relationnel",
  S: "Stable",
  C: "Structuré",
};

type Attempt = {
  id: string;
  status: string;
  answers: Record<string, unknown>;
  questions: AssessmentQuestion[];
  sent_at?: string | null;
  completed_at?: string | null;
  titre?: string;
};

function answerLabel(question: AssessmentQuestion, value: unknown) {
  if (value == null || value === "") return "—";
  if (question.type === "scale" || question.type === "nps") {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return `${n} / ${question.max ?? 5}`;
  }
  return String(value);
}

export function CfaFicheTestsPanel({
  applicationId,
  refreshNonce = 0,
}: {
  applicationId: string;
  refreshNonce?: number;
}) {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [titreLabel, setTitreLabel] = useState("");
  const [curriculumName, setCurriculumName] = useState("");
  const [hasCurriculum, setHasCurriculum] = useState(false);
  const [hasTemplate, setHasTemplate] = useState(false);
  const [curriculumId, setCurriculumId] = useState("");
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [openAttempt, setOpenAttempt] = useState<string | null>(null);
  const [showBank, setShowBank] = useState(false);
  const [diagnostics, setDiagnostics] = useState<(EmployeeTestResults & { profile_id?: string | null }) | null>(
    null,
  );

  async function load() {
    setLoading(true);
    try {
      const [pos, diag] = await Promise.all([
        fetch(`/api/super/cfa/apprenants/${applicationId}/positionnement`).then((r) => r.json()),
        fetch(`/api/super/cfa/apprenants/${applicationId}/diagnostics`).then((r) => r.json()),
      ]);
      setTitreLabel(String(pos.titreLabel ?? ""));
      setCurriculumName(String(pos.curriculumName ?? ""));
      setHasCurriculum(Boolean(pos.hasCurriculum));
      setHasTemplate(Boolean(pos.hasTemplate));
      setCurriculumId(String(pos.curriculumId ?? ""));
      setQuestions(Array.isArray(pos.questions) ? pos.questions : []);
      setAttempts(Array.isArray(pos.attempts) ? pos.attempts : []);
      if (pos.error && !pos.attempts?.length) setMessage(String(pos.error));
      setDiagnostics(diag);
    } catch {
      setMessage("Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [applicationId, refreshNonce]);

  async function send() {
    setSending(true);
    setMessage("");
    try {
      const res = await fetch(`/api/super/cfa/apprenants/${applicationId}/positionnement`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Envoi impossible");
      setMessage(json.emailed ? "Test envoyé par e-mail." : "Lien créé — e-mail non parti.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setSending(false);
    }
  }

  const disc = diagnostics?.disc;
  const discEntries = disc
    ? (["D", "I", "S", "C"] as const).map((key) => ({ key, score: Number(disc[key] ?? 0), label: DISC_LABELS[key] }))
    : [];
  const axes = IDMC_AXIS_KEYS.map((key) => ({
    key,
    label: AXES_LABELS[key],
    score: Math.round(Number(diagnostics?.idmc_axes?.[key] ?? 0)),
  })).sort((a, b) => b.score - a.score);
  const soft = [...(diagnostics?.soft_skills ?? [])].sort((a, b) => b.score - a.score).slice(0, 8);
  const hasPsychometrics = diagnostics ? hasAnyTestResults(diagnostics) : false;
  const bank = questions.filter((q) => q.type !== "section");
  const completed = attempts.some((attempt) => attempt.status === "completed");
  const sent = attempts.length > 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-extrabold">
              <ClipboardList className="h-4 w-4" /> Test de positionnement
            </p>
            <p className="mt-1 text-xs text-[#AEB6CC]">
              {curriculumName
                ? `Cursus ${curriculumName}${titreLabel ? ` · ${titreLabel}` : ""}`
                : titreLabel || "Gabarit du cursus rattaché à la fiche"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {curriculumId ? (
              <a
                href={`/a/preview?kind=positionnement&curriculumId=${encodeURIComponent(curriculumId)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center rounded-full border border-[#26304F] px-4 text-sm font-semibold"
              >
                Voir comme l’apprenant
              </a>
            ) : null}
            <button
              type="button"
              className="h-10 rounded-full border border-[#26304F] px-4 text-sm font-semibold"
              onClick={() => setShowBank((v) => !v)}
            >
              {showBank ? "Masquer les questions" : "Voir les questions"}
            </button>
            <button
              type="button"
              disabled={sending || !hasTemplate}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white disabled:opacity-40"
              onClick={() => void send()}
            >
              <Send className="h-4 w-4" />
              {sending ? "Envoi…" : completed ? "Renvoyer le test" : sent ? "Renvoyer le lien" : "Envoyer le lien du test"}
            </button>
          </div>
        </div>
        {!completed ? (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#E7A92C] bg-[#2A220C] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-extrabold text-[#F6D68B]">Test de positionnement toujours pas fait</p>
              <p className="mt-0.5 text-xs text-[#AEB6CC]">
                {!hasCurriculum
                  ? "Rattachez d’abord un cursus sur la fiche — le test envoyé sera celui de ce cursus."
                  : !hasTemplate
                    ? `Le cursus ${curriculumName || "sélectionné"} n’a pas encore de test. Créez-le dans Super → Cursus.`
                    : sent
                      ? `Le lien a déjà été envoyé pour ${curriculumName || "ce cursus"}, les réponses n’ont pas encore été reçues.`
                      : `Envoyez le lien du test lié au cursus ${curriculumName || "renseigné sur la fiche"}.`}
              </p>
            </div>
            {hasTemplate ? (
              <button
                type="button"
                disabled={sending}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#E7A92C] px-5 text-sm font-extrabold text-[#04140C] disabled:opacity-40"
                onClick={() => void send()}
              >
                <Send className="h-4 w-4" />
                {sending ? "Envoi…" : sent ? "Renvoyer le lien" : "Envoyer le lien du test"}
              </button>
            ) : (
              <a
                href="/super/crm/cfa/cursus"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#E7A92C] px-5 text-sm font-extrabold text-[#F6D68B]"
              >
                {!hasCurriculum ? "Ouvrir Cursus" : "Créer le test"}
              </a>
            )}
          </div>
        ) : null}
        {message ? <p className="mt-3 text-xs text-[#C9C2FF]">{message}</p> : null}
        {showBank ? (
          <ol className="mt-4 space-y-2 text-sm">
            {bank.map((q, i) => (
              <li key={q.id} className="rounded-xl border border-[#26304F] px-3 py-2">
                <span className="text-[#AEB6CC]">{i + 1}. </span>
                {q.prompt}
              </li>
            ))}
          </ol>
        ) : null}
        <div className="mt-4 space-y-2">
          {loading ? <p className="text-xs text-[#AEB6CC]">Chargement…</p> : null}
          {!loading && attempts.length === 0 ? (
            <p className="text-xs text-[#AEB6CC]">Aucun envoi pour l’instant.</p>
          ) : null}
          {attempts.map((attempt) => {
            const open = openAttempt === attempt.id;
            const qs = (attempt.questions?.length ? attempt.questions : questions).filter((q) => q.type !== "section");
            return (
              <div key={attempt.id} className="rounded-xl border border-[#26304F]">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
                  onClick={() => setOpenAttempt(open ? null : attempt.id)}
                >
                  <span className="font-semibold">
                    {attempt.status === "completed" ? "Réponses reçues" : attempt.status === "in_progress" ? "En cours" : "Envoyé"}
                  </span>
                  <span className="text-xs text-[#AEB6CC]">
                    {attempt.completed_at || attempt.sent_at
                      ? new Date(String(attempt.completed_at || attempt.sent_at)).toLocaleString("fr-FR")
                      : ""}
                  </span>
                </button>
                {open ? (
                  <div className="space-y-3 border-t border-[#26304F] px-3 py-3 text-sm">
                    {(() => {
                      const scored = scorePositionnement(qs, attempt.answers ?? {});
                      return scored.max > 0 ? (
                        <div className="rounded-xl bg-[#111831] px-3 py-2">
                          <p className="font-extrabold">
                            {scored.total} / {scored.max}
                          </p>
                          <ul className="mt-2 space-y-1 text-xs text-[#AEB6CC]">
                            {scored.parts.map((part) => (
                              <li key={part.partId}>
                                {part.titre} · {part.score}/{part.max} · {part.label}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null;
                    })()}
                    <ul className="space-y-2">
                      {qs.map((q) => {
                        const given = attempt.answers?.[q.id];
                        const ok = q.correct ? String(given ?? "") === q.correct : null;
                        return (
                          <li key={q.id}>
                            <p className="text-[#AEB6CC]">{q.prompt}</p>
                            <p className="font-semibold" style={{ color: ok === false ? "#E7A92C" : undefined }}>
                              {answerLabel(q, given)}
                              {ok === true ? " · correct" : ok === false ? " · à revoir" : ""}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
        <p className="flex items-center gap-2 text-sm font-extrabold">
          <Brain className="h-4 w-4" /> IDMC · Soft skills · DISC
        </p>
        {!diagnostics?.profile_id ? (
          <p className="mt-2 text-xs text-[#AEB6CC]">Liez un compte apprenant pour afficher les résultats.</p>
        ) : !hasPsychometrics ? (
          <p className="mt-2 text-xs text-[#AEB6CC]">Aucun test passé sur le compte lié.</p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div>
              <p className="text-xs font-extrabold text-[#C9C2FF]">DISC</p>
              {discEntries.length === 0 ? (
                <p className="mt-2 text-xs text-[#AEB6CC]">Non passé</p>
              ) : (
                discEntries.map((item) => (
                  <div key={item.key} className="mt-2">
                    <div className="flex justify-between text-xs">
                      <span>
                        {item.key} · {item.label}
                      </span>
                      <span>{Math.round(item.score)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#1A2340]">
                      <div className="h-full rounded-full bg-[#8B7BFF]" style={{ width: `${Math.max(4, Math.min(100, item.score))}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#5EDCC3]">IDMC</p>
              {axes.every((a) => a.score <= 0) ? (
                <p className="mt-2 text-xs text-[#AEB6CC]">Non passé</p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs">
                  {axes.slice(0, 6).map((axis) => (
                    <li key={axis.key} className="flex justify-between gap-2">
                      <span className="truncate">{axis.label}</span>
                      <span className="shrink-0 text-[#5EDCC3]">{axis.score}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#F5C85C]">Soft skills</p>
              {soft.length === 0 ? (
                <p className="mt-2 text-xs text-[#AEB6CC]">Non passé</p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs">
                  {soft.map((item) => (
                    <li key={item.skill} className="flex justify-between gap-2">
                      <span className="truncate">{item.skill}</span>
                      <span className="shrink-0 text-[#F5C85C]">{Math.round(item.score)}/15</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
