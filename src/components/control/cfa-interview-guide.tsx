"use client";

import { useEffect, useState } from "react";

import {
  CFA_INTERVIEW_QUESTIONS,
  interviewGuideProgress,
  readInterviewGuide,
  type CfaInterviewGuide,
  type CfaInterviewVerdict,
} from "@/lib/cfa/interview-guide";

const VERDICTS: Array<{ value: CfaInterviewVerdict; label: string }> = [
  { value: "favorable", label: "Favorable" },
  { value: "reserve", label: "Réservé" },
  { value: "defavorable", label: "Défavorable" },
];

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
        return;
      }
      setGuide(readInterviewGuide(result.jury_scores ?? next));
      setHint("Trame enregistrée.");
      await onSaved?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold">Trame d’entretien</p>
          <p className="mt-1 text-xs text-[#AEB6CC]">
            Posez les questions dans l’ordre. Remplissez au fur et à mesure, ça s’enregistre.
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
      <div className="mt-4">
        <p className="text-xs text-[#AEB6CC]">Avis à l’issue de l’entretien</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {VERDICTS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                const next = { ...guide, verdict: item.value };
                setGuide(next);
                void save(next);
              }}
              className={`h-10 rounded-full px-4 text-sm font-extrabold ${
                guide.verdict === item.value ? "bg-[#6E5BFF] text-white" : "border border-[#26304F] text-[#AEB6CC]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {hint ? <p className="mt-3 text-xs text-[#6BE3C0]">{hint}</p> : null}
    </div>
  );
}
