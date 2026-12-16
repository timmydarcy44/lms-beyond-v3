"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";

type Props = {
  curriculumId: string;
  title: string;
  questions: AssessmentQuestion[];
  onSaved: () => Promise<void>;
};

function blankQuestion(): AssessmentQuestion {
  return {
    id: `q${Date.now().toString(36)}`,
    prompt: "",
    type: "single",
    options: ["", "", "", ""],
  };
}

const INPUT = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm";

export function CursusPositionnementPanel({ curriculumId, title, questions, onSaved }: Props) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draft, setDraft] = useState<AssessmentQuestion[]>(questions);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const count = questions.filter((q) => q.type !== "section").length;
  const previewHref = `/a/preview?kind=positionnement&curriculumId=${encodeURIComponent(curriculumId)}`;

  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/super/cfa/cursus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_positionnement", curriculumId, ...body }),
    });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(payload.error || "Enregistrement impossible");
      return;
    }
    setEditing(false);
    await onSaved();
  }

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-400">Test de positionnement</h3>
      <p className="mt-1 text-sm text-slate-500">
        40 questions, 4 parties (référentiel), 1 point par bonne réponse. Seuils par partie : 0–3 à renforcer, 4–6 en
        cours, 7–10 acquis. Ouvrez « Voir comme l’apprenant » avant de valider.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={previewHref}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800"
          onClick={() => setPreviewed(true)}
        >
          Voir comme l’apprenant
        </a>
        {count === 0 && !editing ? (
          <button
            type="button"
            disabled={busy}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            onClick={() => void save({ seed: true })}
          >
            {busy ? "Création…" : "Créer le test de positionnement"}
          </button>
        ) : null}
      </div>
      {count > 0 && !editing ? (
        <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3">
          <p className="font-semibold text-slate-900">{title || "Test de positionnement"}</p>
          <p className="mt-1 text-xs text-slate-500">
            {count} question(s){count !== 40 ? " — 40 attendues" : " · 4 parties"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              onClick={() => {
                setDraftTitle(title);
                setDraft(questions.length ? questions : [blankQuestion()]);
                setEditing(true);
              }}
            >
              Modifier le test
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40"
              onClick={() => void save({ action: "clear_positionnement" })}
            >
              Supprimer le test
            </button>
          </div>
        </div>
      ) : null}
      {editing ? (
        <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 p-4">
          <input
            className={INPUT}
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            placeholder="Titre du test"
          />
          {draft.map((question, index) =>
            question.type === "section" ? (
              <p key={question.id} className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {question.prompt}
              </p>
            ) : (
              <div key={question.id} className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-semibold text-slate-400">Question {index + 1}</p>
                  <button
                    type="button"
                    aria-label="Supprimer"
                    onClick={() => setDraft((prev) => prev.filter((_, i) => i !== index))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  className={`${INPUT} mt-2 min-h-[64px]`}
                  value={question.prompt}
                  onChange={(event) =>
                    setDraft((prev) =>
                      prev.map((item, i) => (i === index ? { ...item, prompt: event.target.value } : item)),
                    )
                  }
                />
                {question.type === "single" ? (
                  <textarea
                    className={`${INPUT} mt-2 min-h-[88px]`}
                    value={(question.options ?? []).join("\n")}
                    placeholder="Une proposition par ligne"
                    onChange={(event) =>
                      setDraft((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, options: event.target.value.split("\n") } : item,
                        ),
                      )
                    }
                  />
                ) : null}
              </div>
            ),
          )}
          <button
            type="button"
            className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700"
            onClick={() => setDraft((prev) => [...prev, blankQuestion()])}
          >
            <Plus className="h-4 w-4" /> Ajouter une question
          </button>
          <div className="flex flex-wrap gap-2">
            <a
              href={previewHref}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold"
              onClick={() => setPreviewed(true)}
            >
              Voir comme l’apprenant
            </a>
            <button
              type="button"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold"
              onClick={() => setEditing(false)}
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={busy || !previewed}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              onClick={() => void save({ title: draftTitle, questions: draft })}
            >
              Valider le test
            </button>
          </div>
          {!previewed ? (
            <p className="text-xs text-slate-500">Ouvrez l’aperçu apprenant avant de valider.</p>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}
    </div>
  );
}
