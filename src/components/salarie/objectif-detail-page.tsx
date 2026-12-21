"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

type Item = {
  id: string;
  kind: "objective" | "mission" | "formation";
  title: string;
  ui_status: string;
  due_date: string | null;
  decided_at: string | null;
  manager_name: string | null;
  manager_why: string | null;
  metric_label: string | null;
  deliverable: string | null;
  proof_required: boolean;
  checkpoint_months: number | null;
  current_label: string | null;
  target_label: string | null;
  current_value: number | null;
  progress_pct: number | null;
  skill_labels: string[];
  formation_id: string | null;
};

type Thread = {
  id: string;
  kind: string;
  author_label: string | null;
  body: string | null;
  value: number | null;
  period_label: string | null;
  file_name: string | null;
  help_type: string | null;
  help_status: string | null;
  resolved_at: string | null;
  resolved_by_label: string | null;
  created_at: string;
};

const KIND: Record<string, { label: string; color: string }> = {
  objective: { label: "Objectif", color: "#C9C2FF" },
  mission: { label: "Mission", color: "#8DB8FF" },
  formation: { label: "Formation", color: "#6BE39B" },
};

export function ObjectifDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id ?? "");
  const [item, setItem] = useState<Item | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [bars, setBars] = useState<Array<{ key: string; label: string; value: number | null; state: string }>>([]);
  const [thread, setThread] = useState<Thread[]>([]);
  const [expected, setExpected] = useState<number | null>(null);
  const [remainingLabel, setRemainingLabel] = useState<string | null>(null);
  const [remainingMonths, setRemainingMonths] = useState<number | null>(null);
  const [value, setValue] = useState("");
  const [comment, setComment] = useState("");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpType, setHelpType] = useState("blocking");
  const [helpBody, setHelpBody] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    void fetch(`/api/dashboard/salarie/objectifs/${encodeURIComponent(id)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Introuvable");
        setMissing(null);
        setItem({ ...json.item, skill_labels: json.item.skill_labels ?? [] });
        setBars(json.bars ?? []);
        setThread(json.thread ?? []);
        setExpected(json.expected_pct ?? null);
        setRemainingLabel(json.remaining_label ?? null);
        setRemainingMonths(json.remaining_months ?? null);
        if (json.item?.current_value != null) setValue(String(json.item.current_value));
        if (json.item?.kind === "formation" && json.item.formation_id) {
          router.replace(`/dashboard/salarie/formations/${json.item.formation_id}`);
        }
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Introuvable";
        setMissing(message);
        toast.error(message);
      });
  };

  useEffect(() => {
    if (id) load();
  }, [id]);

  const sendPoint = async () => {
    setBusy(true);
    try {
      const form = new FormData();
      form.set("action", "update");
      if (value) form.set("value", value);
      if (comment) form.set("comment", comment);
      if (link) form.set("link", link);
      if (file) form.set("file", file);
      const res = await fetch(`/api/dashboard/salarie/objectifs/${id}`, { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      toast.success("Point envoyé");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  const sendHelp = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/dashboard/salarie/objectifs/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "help", help_type: helpType, comment: helpBody }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      toast.success("Demande envoyée");
      setHelpOpen(false);
      setHelpBody("");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  if (missing) {
    return (
      <div className="px-8 py-10">
        <Link href="/dashboard/salarie/objectifs" className="text-sm font-semibold text-white/45">
          ‹ Mes objectifs
        </Link>
        <p className="mt-4 text-sm text-white/70">{missing}. Cet objectif n&apos;est pas disponible dans votre espace.</p>
      </div>
    );
  }
  if (!item) return <p className="px-8 py-10 text-sm text-white/50">Chargement…</p>;
  const kind = KIND[item.kind] ?? { label: "Objectif", color: "#C9C2FF" };
  const month = new Date().toLocaleDateString("fr-FR", { month: "long" });
  const delta =
    item.current_value != null && value
      ? Number(value) - item.current_value
      : null;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8" style={{ background: "#070B18" }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard/salarie/objectifs" className="text-sm font-semibold text-white/45">
            ‹ Mes objectifs
          </Link>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#151C3A] px-2.5 py-1 text-[11px] font-semibold" style={{ color: kind.color }}>
              {kind.label}
            </span>
            <span className="rounded-full bg-[#F2CF6B]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F2CF6B]">
              {item.ui_status === "needs_update" ? `Point de ${month} attendu` : item.ui_status === "needs_clarification" ? "À préciser" : "En cours"}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold text-white">{item.title}</h1>
          <p className="mt-2 text-sm text-white/45">
            Décidé avec {item.manager_name || "votre manager"}
            {item.decided_at ? ` le ${new Date(item.decided_at).toLocaleDateString("fr-FR")}` : ""} · point tous les{" "}
            {item.checkpoint_months === 3 ? "trimestres" : "mois"}
          </p>
        </div>
        <button type="button" onClick={() => setHelpOpen(true)} className="h-11 rounded-full border border-[#1C2443] px-4 text-sm font-semibold text-white">
          J&apos;ai besoin d&apos;aide
        </button>
      </div>

      {item.current_label && item.target_label ? (
        <section className="mt-6 rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/40">{item.metric_label || "Valeur actuelle"}</p>
          <p className="mt-2 text-4xl font-extrabold text-white">{item.current_label}</p>
          <p className="mt-1 text-sm text-white/45">
            sur un objectif de {item.target_label}
            {item.due_date ? ` au ${new Date(item.due_date).toLocaleDateString("fr-FR")}` : ""}
          </p>
          <div className="relative mt-4 h-2 rounded-full bg-[#151C3A]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-[#6E5BFF]" style={{ width: `${item.progress_pct ?? 0}%` }} />
            {expected != null ? (
              <span className="absolute top-1/2 h-4 w-px -translate-y-1/2 bg-white/70" style={{ left: `${expected}%` }} />
            ) : null}
          </div>
          <p className="mt-2 text-xs text-white/40">
            {item.progress_pct ?? 0} % · {expected != null ? `le trait = là où il faudrait être (${expected} %)` : ""}
            {remainingLabel ? ` · reste ${remainingLabel}${remainingMonths != null ? ` en ${remainingMonths} mois` : ""}` : ""}
          </p>
          <div className="mt-6 flex h-28 items-end gap-2">
            {bars.map((bar) => (
              <div key={bar.key} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-md"
                  style={{
                    height: `${Math.max(8, bar.value != null && item.target_value ? Math.min(100, (bar.value / item.target_value) * 100) : 12)}%`,
                    background: bar.state === "future" ? "#1C2443" : bar.state === "current" ? "#F2CF6B" : "#6E5BFF",
                  }}
                />
                <span className="text-[10px] text-white/35">{bar.label}</span>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5 text-sm text-white/55">
          Objectif sans mesure : à préciser avec votre manager.
        </section>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5">
          <h2 className="text-lg font-extrabold text-white">Ce qui est attendu</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Comment on mesure" value={item.metric_label || item.deliverable || "—"} />
            <Row label={item.kind === "mission" ? "Livrable" : "Cible"} value={item.kind === "mission" ? item.deliverable || "—" : item.target_label || "—"} />
            <Row label="Échéance" value={item.due_date ? new Date(item.due_date).toLocaleDateString("fr-FR") : "—"} />
            <Row label="Preuve demandée" value={item.proof_required ? "Oui" : "Facultative"} />
          </dl>
          {item.manager_why ? (
            <div className="mt-4 rounded-2xl bg-[#151C3A] px-4 py-3 text-sm text-white/70">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/35">Pourquoi, selon {item.manager_name || "votre manager"}</p>
              <p className="mt-1">« {item.manager_why} »</p>
            </div>
          ) : null}
        </section>

        <section className="rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5">
          <h2 className="text-lg font-extrabold text-white">Mon point de {month}</h2>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="mt-3 h-12 w-full rounded-2xl border border-[#1C2443] bg-[#151C3A] px-3 text-lg font-extrabold text-white"
          />
          {delta != null && delta !== 0 ? (
            <p className="mt-1 text-sm text-[#6BE39B]">
              {delta > 0 ? "+" : ""}
              {delta} ce mois
            </p>
          ) : null}
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={3}
            placeholder="Ce que vous avez fait ce mois — facultatif"
            className="mt-3 w-full rounded-2xl border border-[#1C2443] bg-[#151C3A] px-3 py-2 text-sm text-white"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="text-xs text-white/45" />
            <input
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="Lien"
              className="h-10 flex-1 rounded-full border border-[#1C2443] bg-[#151C3A] px-3 text-sm text-white"
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendPoint()}
            className="mt-4 h-11 w-full rounded-full bg-white text-sm font-semibold text-[#070B18]"
          >
            Envoyer mon point →
          </button>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5">
          <h2 className="text-lg font-extrabold text-white">Ce qui peut t&apos;aider</h2>
          {(item.skill_labels ?? []).length ? (
            <p className="mt-2 text-sm text-white/55">Compétences liées : {item.skill_labels.join(", ")}</p>
          ) : (
            <p className="mt-2 text-sm text-white/45">Pas encore de ressource liée.</p>
          )}
          <Link href="/dashboard/salarie/bilans" className="mt-3 inline-block text-sm font-semibold text-[#C9C2FF]">
            Voir mon bilan →
          </Link>
        </section>
        <section className="rounded-[24px] border border-[#1C2443] bg-[#0F1428] p-5">
          <h2 className="text-lg font-extrabold text-white">Échanges avec {item.manager_name || "votre manager"}</h2>
          <ul className="mt-3 space-y-3">
            {thread.map((entry) => (
              <li key={entry.id} className="rounded-2xl bg-[#151C3A] px-3 py-2 text-sm">
                <p className="text-xs text-white/40">
                  {entry.author_label} · {new Date(entry.created_at).toLocaleDateString("fr-FR")}
                  {entry.kind === "help" ? " · difficulté" : ""}
                </p>
                <p className="mt-1 text-white/80">{entry.body || (entry.value != null ? `Point : ${entry.value}` : entry.file_name)}</p>
                {entry.help_status === "open" ? <p className="mt-1 text-xs text-[#F2CF6B]">Ouverte</p> : null}
                {entry.resolved_at ? (
                  <p className="mt-1 text-xs text-[#6BE39B]">
                    Résolue par {entry.resolved_by_label} le {new Date(entry.resolved_at).toLocaleDateString("fr-FR")}
                  </p>
                ) : null}
              </li>
            ))}
            {thread.length === 0 ? <p className="text-sm text-white/40">Pas encore d&apos;échange.</p> : null}
          </ul>
        </section>
      </div>

      {helpOpen ? (
        <div className="fixed inset-0 z-[200] grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-[#0F1428] p-6">
            <h2 className="text-lg font-extrabold text-white">J&apos;ai besoin d&apos;aide</h2>
            <select
              value={helpType}
              onChange={(event) => setHelpType(event.target.value)}
              className="mt-3 h-11 w-full rounded-2xl border border-[#1C2443] bg-[#151C3A] px-3 text-sm text-white"
            >
              <option value="blocking">Bloquant</option>
              <option value="time">Manque de temps</option>
              <option value="resource">Besoin d&apos;une ressource</option>
              <option value="other">Autre</option>
            </select>
            <textarea
              value={helpBody}
              onChange={(event) => setHelpBody(event.target.value)}
              rows={4}
              placeholder="Je rencontre des difficultés à…"
              className="mt-3 w-full rounded-2xl border border-[#1C2443] bg-[#151C3A] px-3 py-2 text-sm text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setHelpOpen(false)} className="h-11 px-4 text-sm text-white/60">
                Annuler
              </button>
              <button type="button" disabled={busy} onClick={() => void sendHelp()} className="h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white">
                Envoyer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-[#1C2443] py-2">
      <dt className="text-white/40">{label}</dt>
      <dd className="text-right font-semibold text-white">{value}</dd>
    </div>
  );
}
