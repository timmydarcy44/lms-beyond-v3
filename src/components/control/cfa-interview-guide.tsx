"use client";

import { useEffect, useState } from "react";

import {
  CFA_INTERVIEW_QUESTIONS,
  interviewGuideComplete,
  interviewGuideProgress,
  readInterviewGuide,
  VERDICT_LABELS,
  type CfaInterviewGuide,
} from "@/lib/cfa/interview-guide";

export function CfaInterviewGuideForm({
  applicationId,
  juryScores,
  onSaved,
}: {
  applicationId: string;
  juryScores: Record<string, unknown> | null | undefined;
  onSaved?: () => Promise<void> | void;
}) {
  const [guide, setGuide] = useState<CfaInterviewGuide>(() => readInterviewGuide(juryScores));
  const [openId, setOpenId] = useState(CFA_INTERVIEW_QUESTIONS[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const progress = interviewGuideProgress(guide);
  const complete = interviewGuideComplete(guide);

  useEffect(() => {
    setGuide(readInterviewGuide(juryScores));
  }, [juryScores]);

  async function save(next: CfaInterviewGuide) {
    setBusy(true);
    setHint("");
    try {
      const response = await fetch("/api/super-admin/crm/cfa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_interview_guide", id: applicationId, interviewGuide: next }),
      });
      const result = await response.json();
      if (!response.ok) {
        setHint(result.error || "Enregistrement impossible.");
        return false;
      }
      setGuide(readInterviewGuide(result.jury_scores ?? next));
      setHint("Trame enregistrée.");
      await onSaved?.();
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function askAvis() {
    if (!complete) {
      setHint("Complétez les 8 questions avant de demander l’avis.");
      return;
    }
    setBusy(true);
    setHint("");
    try {
      const saved = await save(guide);
      if (!saved) return;
      setBusy(true);
      const response = await fetch("/api/super-admin/crm/cfa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suggest_interview_verdict", id: applicationId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setHint(result.error || "Avis impossible.");
        return;
      }
      setGuide(readInterviewGuide(result.jury_scores));
      setHint("Premier avis généré.");
      await onSaved?.();
    } finally {
      setBusy(false);
    }
  }

  const verdictTone =
    guide.verdict === "favorable"
      ? "border-[#14A37F] bg-[#0E2A1D] text-[#6BE3C0]"
      : guide.verdict === "defavorable"
        ? "border-[#FF8A98] bg-[#3A1520] text-[#FF8A98]"
        : "border-[#E7A92C] bg-[#3A2A0E] text-[#F6D68B]";

  return (
    <div className="rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold">Trame d’entretien</p>
          <p className="mt-1 text-xs text-[#AEB6CC]">
            Remplissez les 8 questions, puis cliquez sur Avis : l’IA propose un premier regard.
          </p>
        </div>
        <span className="rounded-full bg-[#241C4A] px-3 py-1 text-xs font-extrabold text-[#B9AFFF]">
          {progress.filled} / {progress.total}
        </span>
      </div>
      <ol className="mt-4 space-y-2">
        {CFA_INTERVIEW_QUESTIONS.map((item, index) => {
          const filled = Boolean((guide.answers[item.id] ?? "").trim());
          const open = openId === item.id;
          return (
            <li key={item.id} className="overflow-hidden rounded-2xl border border-[#1A2340]">
              <button
                type="button"
                onClick={() => setOpenId(open ? "" : item.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                      filled ? "bg-[#6BE3C0] text-[#04140C]" : "bg-[#1A2340] text-[#AEB6CC]"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold">{item.title}</span>
                    {!open ? <span className="block text-xs text-[#6C7593]">{item.prompt}</span> : null}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#8DB8FF]">{open ? "Replier" : filled ? "Relire" : "Ouvrir"}</span>
              </button>
              {open ? (
                <div className="border-t border-[#1A2340] px-4 py-3">
                  <p className="text-sm text-[#C9D2E8]">{item.prompt}</p>
                  <textarea
                    aria-label={item.title}
                    value={guide.answers[item.id] ?? ""}
                    onChange={(event) =>
                      setGuide((current) => ({
                        ...current,
                        answers: { ...current.answers, [item.id]: event.target.value },
                      }))
                    }
                    rows={4}
                    className="mt-3 w-full rounded-2xl border border-[#26304F] bg-[#111831] p-3 text-sm text-[#EEF1F8]"
                    placeholder="Notes prises pendant l’échange…"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void save(guide)}
                    className="mt-3 h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white disabled:opacity-50"
                  >
                    Enregistrer cette question
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="mt-4 rounded-2xl border border-[#1A2340] p-4">
        <p className="text-sm font-extrabold">Avis</p>
        <p className="mt-1 text-xs text-[#AEB6CC]">
          {complete
            ? "L’IA lit vos notes et propose Favorable, Non favorable, ou Des réserves."
            : `Encore ${progress.total - progress.filled} question${progress.total - progress.filled > 1 ? "s" : ""} à remplir.`}
        </p>
        <button
          type="button"
          disabled={busy || !complete}
          onClick={() => void askAvis()}
          className="mt-3 h-11 w-full rounded-full bg-[#6E5BFF] text-sm font-extrabold text-white disabled:opacity-40"
        >
          {busy ? "Rédaction de l’avis…" : guide.verdict ? "Relancer l’avis" : "Avis"}
        </button>
        {guide.verdict ? (
          <div className={`mt-4 rounded-2xl border px-4 py-3 ${verdictTone}`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">
              Premier avis {guide.source === "ai" ? "· IA" : ""}
            </p>
            <p className="mt-1 text-lg font-extrabold">{VERDICT_LABELS[guide.verdict]}</p>
            {guide.rationale ? <p className="mt-2 text-sm leading-relaxed">{guide.rationale}</p> : null}
            {guide.verdict === "reserve" || guide.reservations.length ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                {guide.reservations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
      {hint ? <p className="mt-3 text-xs text-[#6BE3C0]">{hint}</p> : null}
    </div>
  );
}
