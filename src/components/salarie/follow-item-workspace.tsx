"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { LeanFollowContext } from "@/lib/entreprise/follow-lean-context";

export type FollowDetailItem = {
  id: string;
  title: string;
  kind?: string | null;
  description?: string | null;
  status?: string | null;
  due_date?: string | null;
  metric_label?: string | null;
  current_value?: number | null;
  target_value?: number | null;
  start_value?: number | null;
  deliverable?: string | null;
  proof_text?: string | null;
  proof_file_name?: string | null;
  proof_file_path?: string | null;
  proof_submitted_at?: string | null;
  difficulty_text?: string | null;
  difficulty_at?: string | null;
};

const KIND_LABEL: Record<string, string> = {
  objective: "Objectif",
  mission: "Mission",
  formation: "Formation",
};

export function FollowItemWorkspace({
  item,
  lean,
  mode,
  employeeId,
  tone = "light",
  onClose,
  onUpdated,
}: {
  item: FollowDetailItem;
  lean: LeanFollowContext | null;
  mode: "employee" | "rh";
  employeeId?: string;
  tone?: "light" | "dark";
  onClose?: () => void;
  onUpdated?: (item: FollowDetailItem) => void;
}) {
  const [proofText, setProofText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [difficulty, setDifficulty] = useState("");
  const [busy, setBusy] = useState<"proof" | "difficulty" | "reply" | null>(null);
  const [thread, setThread] = useState<Array<{
    id: string;
    kind: string;
    body: string | null;
    help_status: string | null;
    author_label: string | null;
    created_at: string;
    resolved_by_label?: string | null;
  }>>([]);
  const [reply, setReply] = useState("");

  const loadThread = () => {
    if (mode !== "rh" || !employeeId) return;
    void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/thread?missionId=${item.id}`)
      .then((res) => res.json())
      .then((json: { thread?: typeof thread }) => setThread(json.thread ?? []))
      .catch(() => undefined);
  };

  useEffect(() => {
    loadThread();
  }, [mode, employeeId, item.id]);

  const kind = KIND_LABEL[item.kind ?? "mission"] ?? "Mission";
  const dark = tone === "dark";
  const card = dark
    ? "rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5"
    : "rounded-[24px] border border-[#E7E6E1] bg-white p-5";
  const titleCls = dark ? "text-white" : "text-[#0B0F1E]";
  const muted = dark ? "text-white/55" : "text-[#6B7185]";

  const proofHref =
    mode === "rh" && employeeId && (item.proof_file_path || item.proof_file_name)
      ? `/api/dashboard/entreprise/employees/${employeeId}/follow/proof?itemId=${item.id}`
      : null;

  const send = async (kindSubmit: "proof" | "difficulty") => {
    if (kindSubmit === "proof" && !proofText.trim() && !file) {
      toast.error("Ajoutez un texte ou un fichier.");
      return;
    }
    if (kindSubmit === "difficulty" && difficulty.trim().length < 8) {
      toast.error("Décrivez la difficulté un peu plus précisément.");
      return;
    }
    setBusy(kindSubmit);
    try {
      const form = new FormData();
      form.set("id", item.id);
      if (kindSubmit === "proof") {
        if (proofText.trim()) form.set("proof_text", proofText.trim());
        if (file) form.set("file", file);
      } else {
        form.set("difficulty_text", difficulty.trim());
      }
      const res = await fetch("/api/dashboard/apprenant/missions", { method: "POST", body: form });
      const json = (await res.json()) as { mission?: FollowDetailItem; error?: string };
      if (!res.ok || !json.mission) throw new Error(json.error ?? "Envoi impossible");
      toast.success(kindSubmit === "proof" ? "Preuve envoyée à votre entreprise" : "Difficulté transmise à votre RH");
      onUpdated?.(json.mission);
      setProofText("");
      setDifficulty("");
      setFile(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {mode === "employee" ? (
            <Link href="/dashboard/salarie/objectifs" className={`text-sm font-semibold ${muted}`}>
              ← Mes objectifs
            </Link>
          ) : onClose ? (
            <button type="button" onClick={onClose} className={`text-sm font-semibold ${muted}`}>
              ← Retour au suivi
            </button>
          ) : null}
          <p className={`mt-3 text-xs font-semibold uppercase tracking-[0.18em] ${muted}`}>{kind}</p>
          <h1 className={`mt-1 text-3xl font-extrabold tracking-tight ${titleCls}`}>{item.title}</h1>
          {item.description ? <p className={`mt-2 max-w-3xl text-sm ${muted}`}>{item.description}</p> : null}
        </div>
        <span className={dark ? "rounded-full bg-white/10 px-3 py-1 text-xs font-semibold" : "rounded-full bg-[#F4F4F1] px-3 py-1 text-xs font-semibold text-[#0B0F1E]"}>
          {item.status === "completed" ? "Terminé" : item.proof_submitted_at ? "Preuve reçue" : "En cours"}
        </span>
      </header>

      <section className={card}>
        <h2 className={`text-lg font-extrabold ${titleCls}`}>Pourquoi cette action (lean)</h2>
        <p className={`mt-2 text-sm leading-relaxed ${muted}`}>{lean?.why ?? "Les tests n'ont pas encore été reliés à cette action."}</p>
        {lean?.levers.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {lean.levers.map((lever) => (
              <li key={lever} className={dark ? "rounded-2xl bg-white/5 px-3 py-2 text-sm" : "rounded-2xl bg-[#F4F4F1] px-3 py-2 text-sm text-[#0B0F1E]"}>
                {lever}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <article>
            <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>DISC</p>
            <p className={`mt-1 font-semibold ${titleCls}`}>{lean?.disc?.dominant ?? "Non renseigné"}</p>
            <p className={`mt-1 text-sm ${muted}`}>{lean?.disc?.observation ?? "Aucun résultat DISC lu — les tests existants ne sont pas modifiés."}</p>
          </article>
          <article>
            <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>IDMC</p>
            <p className={`mt-1 font-semibold ${titleCls}`}>{lean?.idmc?.strong ?? "Non renseigné"}</p>
            {lean?.idmc?.weak ? <p className={`mt-1 text-sm ${muted}`}>À renforcer : {lean.idmc.weak}</p> : null}
            <p className={`mt-1 text-sm ${muted}`}>{lean?.idmc?.observation ?? "Aucun résultat IDMC lu."}</p>
          </article>
          <article>
            <p className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>Soft skills</p>
            <p className={`mt-1 font-semibold ${titleCls}`}>
              {lean?.soft?.develop[0] ? `Priorité : ${lean.soft.develop[0]}` : "Non renseigné"}
            </p>
            <p className={`mt-1 text-sm ${muted}`}>{lean?.soft?.observation ?? "Aucun résultat soft skills lu."}</p>
          </article>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className={`text-lg font-extrabold ${titleCls}`}>Cadre de l&apos;action</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ["Livrable", item.deliverable || "À préciser avec le manager"],
              ["Indicateur", item.metric_label ? `${item.current_value ?? "—"} / ${item.target_value ?? "—"} (${item.metric_label})` : "—"],
              ["Échéance", item.due_date ? new Date(item.due_date).toLocaleDateString("fr-FR") : "Non fixée"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-b border-white/10 py-2 last:border-0">
                <dt className={muted}>{label}</dt>
                <dd className={`text-right font-semibold ${titleCls}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={card}>
          <h2 className={`text-lg font-extrabold ${titleCls}`}>Preuve de réalisation</h2>
          {item.proof_text || item.proof_file_name ? (
            <div className="mt-3 space-y-2 text-sm">
              {item.proof_submitted_at ? (
                <p className={muted}>Envoyée le {new Date(item.proof_submitted_at).toLocaleDateString("fr-FR")}</p>
              ) : null}
              {item.proof_text ? <p className={`whitespace-pre-wrap ${titleCls}`}>{item.proof_text}</p> : null}
              {item.proof_file_name ? (
                proofHref ? (
                  <a href={proofHref} className="inline-block font-semibold text-[#6E5BFF]">
                    Télécharger {item.proof_file_name}
                  </a>
                ) : (
                  <p className={titleCls}>Fichier : {item.proof_file_name}</p>
                )
              ) : null}
            </div>
          ) : (
            <p className={`mt-2 text-sm ${muted}`}>Pas encore de preuve.</p>
          )}
          {mode === "employee" ? (
            <div className="mt-4 space-y-3">
              <textarea
                value={proofText}
                onChange={(event) => setProofText(event.target.value)}
                rows={4}
                placeholder="Je décris ce qui a été réalisé…"
                className={dark ? "w-full rounded-2xl border border-white/15 bg-[#07080B] px-3 py-2 text-sm text-white" : "w-full rounded-2xl border border-[#E7E6E1] px-3 py-2 text-sm"}
              />
              <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className={`block w-full text-sm ${muted}`} />
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void send("proof")}
                className="h-11 w-full rounded-full bg-[#6E5BFF] text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy === "proof" ? "Envoi…" : "Envoyer la preuve"}
              </button>
            </div>
          ) : null}
        </section>
      </div>

      <section className={card}>
        <h2 className={`text-lg font-extrabold ${titleCls}`}>Je rencontre des difficultés à…</h2>
        <p className={`mt-1 text-sm ${muted}`}>
          Bloquant, manque de temps, besoin d&apos;aide : cela remonte au suivi entreprise, sans modifier les tests.
        </p>
        {item.difficulty_text ? (
          <p className={`mt-3 whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${dark ? "bg-[#3A1F12] text-[#FFD0B5]" : "bg-[#FFF3E0] text-[#B26A00]"}`}>
            {item.difficulty_text}
            {item.difficulty_at ? (
              <span className="mt-2 block text-xs opacity-80">
                Signalé le {new Date(item.difficulty_at).toLocaleDateString("fr-FR")}
              </span>
            ) : null}
          </p>
        ) : mode === "rh" ? (
          <p className={`mt-3 text-sm ${muted}`}>Aucune difficulté signalée.</p>
        ) : null}
        {mode === "employee" ? (
          <div className="mt-4 space-y-3">
            <textarea
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              rows={4}
              placeholder="Je rencontre des difficultés à… (contexte, ce qui bloque, de l'aide attendue)"
              className={dark ? "w-full rounded-2xl border border-white/15 bg-[#07080B] px-3 py-2 text-sm text-white" : "w-full rounded-2xl border border-[#E7E6E1] px-3 py-2 text-sm"}
            />
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void send("difficulty")}
              className={dark ? "h-11 rounded-full border border-white/20 px-5 text-sm font-semibold text-white disabled:opacity-50" : "h-11 rounded-full border border-[#E7E6E1] px-5 text-sm font-semibold disabled:opacity-50"}
            >
              {busy === "difficulty" ? "Envoi…" : "Signaler la difficulté"}
            </button>
          </div>
        ) : null}
      </section>

      {mode === "rh" && employeeId ? (
        <section className={card}>
          <h2 className={`text-lg font-extrabold ${titleCls}`}>Échanges avec le collaborateur</h2>
          <ul className="mt-3 space-y-2">
            {thread.map((entry) => (
              <li key={entry.id} className="rounded-2xl bg-[#F4F4F1] px-3 py-2 text-sm">
                <p className="text-xs text-[#6B7185]">
                  {entry.author_label} · {new Date(entry.created_at).toLocaleDateString("fr-FR")} · {entry.kind}
                </p>
                <p className="mt-1">{entry.body}</p>
                {entry.help_status === "open" ? (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-[#1E8E4E]"
                    onClick={() => {
                      void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/thread`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "resolve", thread_id: entry.id, mission_id: item.id }),
                      }).then(() => loadThread());
                    }}
                  >
                    Marquer résolue
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          <textarea
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            rows={3}
            placeholder="Répondre au collaborateur…"
            className="mt-3 w-full rounded-2xl border border-[#E7E6E1] px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={busy !== null || !reply.trim()}
            onClick={() => {
              setBusy("reply");
              void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/thread`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reply", mission_id: item.id, body: reply }),
              })
                .then(() => {
                  setReply("");
                  loadThread();
                })
                .finally(() => setBusy(null));
            }}
            className="mt-3 h-11 rounded-full bg-[#0B0F1E] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            Envoyer la réponse
          </button>
        </section>
      ) : null}
    </div>
  );
}
