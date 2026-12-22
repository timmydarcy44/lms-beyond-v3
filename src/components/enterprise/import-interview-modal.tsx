"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

type Extracted = {
  type: string | null;
  date: string | null;
  manager_name: string | null;
  wishes: string | null;
  signed: boolean | null;
  synthesis?: string | null;
  evaluation_grid?: Array<{
    criterion: string;
    score?: string | null;
    scale?: string | null;
    comment?: string | null;
    level?: "strength" | "ok" | "gap" | null;
  }>;
  grid_insights?: { strengths?: string[]; gaps?: string[]; summary?: string | null };
  objectives: Array<{
    title: string;
    metric?: string | null;
    target?: number | null;
    description?: string | null;
    due_date?: string | null;
  }>;
  missions: Array<{
    title: string;
    description?: string | null;
    due_date?: string | null;
    owner?: string | null;
  }>;
  training_needs: Array<{ title: string; description?: string | null; due_date?: string | null }>;
};

export function ImportInterviewModal({
  employeeId,
  open,
  onClose,
  onImported,
}: {
  employeeId: string;
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const [tab, setTab] = useState<"paste" | "file">("file");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [extracted, setExtracted] = useState<Extracted | null>(null);
  const [nextDate, setNextDate] = useState<string | null>(null);
  const [create, setCreate] = useState({ objectives: true, missions: true, training: true });
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open || typeof document === "undefined") return null;

  const canExtract = tab === "file" ? Boolean(file) : text.trim().length >= 20;

  const extract = async () => {
    setBusy(true);
    try {
      const form = new FormData();
      form.set("action", "extract");
      if (tab === "file" && file) form.set("file", file);
      else form.set("text", text);
      const res = await fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/import`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as {
        extracted?: Extracted;
        nextLegal?: { items?: Array<{ key: string; date: string }> };
        text?: string;
        error?: string;
      };
      if (!res.ok || !json.extracted) throw new Error(json.error ?? "Extraction impossible");
      setExtracted(json.extracted);
      if (json.text) setText(json.text);
      setNextDate(json.nextLegal?.items?.find((item) => item.key === "next_parcours")?.date ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Extraction impossible");
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    if (!extracted) return;
    setBusy(true);
    try {
      const createItems = [
        create.objectives ? "objectives" : null,
        create.missions ? "missions" : null,
        create.training ? "training" : null,
      ].filter(Boolean);
      const form = new FormData();
      form.set("action", "commit");
      form.set("extracted", JSON.stringify(extracted));
      form.set("create_items", JSON.stringify(createItems));
      form.set("text", text);
      if (file) form.set("file", file);
      const res = await fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/import`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
      toast.success("Compte rendu enregistré, plan d'action en suivi");
      onImported();
      setExtracted(null);
      setText("");
      setFile(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/40 p-4 lg:pl-[248px]">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white">
        <div className="flex items-start justify-between border-b border-[#E7E6E1] px-6 py-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0B0F1E]">Importer un entretien passé</h2>
            <p className="mt-1 text-sm text-[#6B7185]">
              Déposez le compte rendu : Byound rédige une synthèse et un plan d&apos;action. Vous vérifiez avant d&apos;enregistrer.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[#6B7185]">
            ×
          </button>
        </div>
        <div className="grid min-h-0 flex-1 gap-0 overflow-auto lg:grid-cols-2">
          <div className="border-b border-[#E7E6E1] p-5 lg:border-b-0 lg:border-r">
            <div className="mb-3 inline-flex rounded-full bg-[#F4F4F1] p-1 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setTab("file")}
                className={`rounded-full px-3 py-1 ${tab === "file" ? "bg-white text-[#0B0F1E]" : "text-[#6B7185]"}`}
              >
                Déposer un fichier
              </button>
              <button
                type="button"
                onClick={() => setTab("paste")}
                className={`rounded-full px-3 py-1 ${tab === "paste" ? "bg-white text-[#0B0F1E]" : "text-[#6B7185]"}`}
              >
                Coller le texte
              </button>
            </div>
            {tab === "file" ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const next = event.dataTransfer.files[0];
                  if (next) {
                    setFile(next);
                    setExtracted(null);
                  }
                }}
                className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9C6BF] bg-[#FBFBF8] px-4 text-center"
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
                  className="hidden"
                  onChange={(event) => {
                    const next = event.target.files?.[0] ?? null;
                    setFile(next);
                    setExtracted(null);
                  }}
                />
                <p className="font-semibold text-[#0B0F1E]">
                  {file ? file.name : "PDF, Word, image ou texte"}
                </p>
                <p className="mt-1 text-sm text-[#6B7185]">
                  {file
                    ? `${Math.round(file.size / 1024)} Ko · cliquez pour changer`
                    : "Glissez-déposez ou cliquez · 8 Mo max · grilles d’évaluation lues"}
                </p>
              </button>
            ) : (
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={16}
                placeholder="ENTRETIEN PROFESSIONNEL — date, bilan, souhaits, plan d'action…"
                className="w-full rounded-2xl border border-[#E7E6E1] px-3 py-3 font-mono text-sm"
              />
            )}
            <button
              type="button"
              onClick={() => void extract()}
              disabled={busy || !canExtract}
              className="mt-3 h-10 rounded-full bg-[#0B0F1E] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Lecture…" : "Analyser : synthèse et plan d’action"}
            </button>
          </div>
          <div className="p-5">
            <p className="text-sm font-extrabold text-[#0B0F1E]">Ce que Byound a compris</p>
            {extracted ? (
              <dl className="mt-3 space-y-2 text-sm">
                {(
                  [
                    ["Type", extracted.type ?? ""],
                    ["Date", extracted.date ?? ""],
                    ["Avec", extracted.manager_name ?? ""],
                    ["Souhaits", extracted.wishes ?? ""],
                    ["Signé", extracted.signed == null ? "" : extracted.signed ? "Oui" : "Non"],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 border-b border-[#F1EFE9] py-2">
                    <dt className="text-[#6B7185]">{label}</dt>
                    <dd className="text-right font-semibold text-[#0B0F1E]">{value || "—"}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm text-[#6B7185]">
                Importez un compte rendu déjà réalisé, puis cliquez sur Analyser.
              </p>
            )}
            {extracted ? (
              <div className="mt-4 rounded-2xl border border-[#E7E6E1] bg-white p-3">
                <p className="text-sm font-extrabold text-[#0B0F1E]">Synthèse</p>
                <textarea
                  value={extracted.synthesis ?? ""}
                  onChange={(event) =>
                    setExtracted((current) =>
                      current ? { ...current, synthesis: event.target.value } : current,
                    )
                  }
                  rows={8}
                  placeholder="Faits, y compris la grille, puis accords et prochaines étapes."
                  className="mt-2 w-full rounded-xl border border-[#E7E6E1] px-3 py-2 text-sm leading-6 text-[#0B0F1E]"
                />
              </div>
            ) : null}
            {extracted?.evaluation_grid && extracted.evaluation_grid.length > 0 ? (
              <div className="mt-4 rounded-2xl border border-[#E7E6E1] bg-[#FBFBF8] p-3">
                <p className="text-sm font-extrabold text-[#0B0F1E]">Grille d&apos;évaluation</p>
                {extracted.grid_insights?.summary ? (
                  <p className="mt-1 text-sm text-[#3D4456]">{extracted.grid_insights.summary}</p>
                ) : null}
                <ul className="mt-2 space-y-1.5 text-sm">
                  {extracted.evaluation_grid.map((row) => (
                    <li key={row.criterion} className="flex justify-between gap-3">
                      <span className="text-[#0B0F1E]">
                        {row.criterion}
                        {row.comment ? <span className="block text-xs text-[#6B7185]">{row.comment}</span> : null}
                      </span>
                      <span
                        className={
                          row.level === "gap"
                            ? "shrink-0 font-semibold text-[#B42318]"
                            : row.level === "strength"
                              ? "shrink-0 font-semibold text-[#1E8E4E]"
                              : "shrink-0 font-semibold text-[#0B0F1E]"
                        }
                      >
                        {row.score ||
                          (row.level === "gap"
                            ? "Non acquis"
                            : row.level === "strength"
                              ? "Acquis"
                              : row.level === "ok"
                                ? "En cours"
                                : "—")}
                      </span>
                    </li>
                  ))}
                </ul>
                {extracted.grid_insights?.gaps?.length ? (
                  <p className="mt-2 text-xs text-[#6B7185]">
                    Écarts retenus pour le plan : {extracted.grid_insights.gaps.join(" · ")}
                  </p>
                ) : null}
              </div>
            ) : null}
            {extracted ? (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-extrabold">Plan d&apos;action à suivre</p>
                <p className="text-xs text-[#6B7185]">
                  {extracted.objectives.length + extracted.missions.length + extracted.training_needs.length} item
                  {extracted.objectives.length + extracted.missions.length + extracted.training_needs.length > 1
                    ? "s"
                    : ""}{" "}
                  proposés. Vérifiez, puis enregistrez pour lancer le suivi.
                </p>
                {extracted.objectives.length === 0 &&
                extracted.missions.length === 0 &&
                extracted.training_needs.length === 0 ? (
                  <p className="text-sm text-[#6B7185]">
                    Aucune action extraite. Vous pourrez en ajouter à la main après l&apos;enregistrement.
                  </p>
                ) : null}
                {extracted.objectives.map((row) => (
                  <label key={row.title} className="flex items-start gap-2 rounded-2xl bg-[#F4F1FF] px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={create.objectives}
                      onChange={(e) => setCreate((c) => ({ ...c, objectives: e.target.checked }))}
                    />
                    <span>
                      <span className="font-semibold">Objectif · {row.title}</span>
                      {row.metric ? (
                        <span className="block text-xs text-[#6B7185]">
                          Indicateur : {row.metric}
                          {row.target != null ? ` · cible ${row.target}` : ""}
                        </span>
                      ) : null}
                      {row.description ? <span className="mt-1 block text-xs leading-5 text-[#3D4456]">{row.description}</span> : null}
                      {row.due_date ? (
                        <span className="mt-1 block text-xs text-[#6B7185]">
                          Échéance : {new Date(row.due_date).toLocaleDateString("fr-FR")}
                        </span>
                      ) : null}
                    </span>
                  </label>
                ))}
                {extracted.missions.map((row) => (
                  <label key={row.title} className="flex items-start gap-2 rounded-2xl bg-[#F4F1FF] px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={create.missions}
                      onChange={(e) => setCreate((c) => ({ ...c, missions: e.target.checked }))}
                    />
                    <span>
                      <span className="font-semibold">Action · {row.title}</span>
                      {row.owner ? <span className="block text-xs text-[#6B7185]">Pilote : {row.owner}</span> : null}
                      {row.description ? <span className="mt-1 block text-xs leading-5 text-[#3D4456]">{row.description}</span> : null}
                      {row.due_date ? (
                        <span className="mt-1 block text-xs text-[#6B7185]">
                          Échéance : {new Date(row.due_date).toLocaleDateString("fr-FR")}
                        </span>
                      ) : null}
                    </span>
                  </label>
                ))}
                {extracted.training_needs.map((row) => (
                  <label key={row.title} className="flex items-start gap-2 rounded-2xl bg-[#F4F1FF] px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={create.training}
                      onChange={(e) => setCreate((c) => ({ ...c, training: e.target.checked }))}
                    />
                    <span>
                      <span className="font-semibold">Formation · {row.title}</span>
                      {row.description ? <span className="mt-1 block text-xs leading-5 text-[#3D4456]">{row.description}</span> : null}
                      {row.due_date ? (
                        <span className="mt-1 block text-xs text-[#6B7185]">
                          Échéance : {new Date(row.due_date).toLocaleDateString("fr-FR")}
                        </span>
                      ) : null}
                    </span>
                  </label>
                ))}
                {nextDate ? (
                  <p className="rounded-2xl bg-[#E6F6EC] px-3 py-2 text-sm text-[#1E8E4E]">
                    Prochain entretien de parcours recalculé : avant le {new Date(nextDate).toLocaleDateString("fr-FR")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E7E6E1] px-6 py-4">
          <button type="button" onClick={onClose} className="h-11 rounded-full px-4 text-sm font-semibold">
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void commit()}
            disabled={!extracted || busy}
            className="h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            Enregistrer et lancer le suivi
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
