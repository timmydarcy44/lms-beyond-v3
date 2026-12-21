"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  kind: "objective" | "mission" | "formation";
  title: string;
  ui_status: "needs_update" | "needs_clarification" | "in_progress" | "completed";
  due_date: string | null;
  measure_line: string | null;
  progress_pct: number | null;
  current_value: number | null;
  target_value: number | null;
  formation_id: string | null;
};

const KIND: Record<string, { label: string; color: string }> = {
  objective: { label: "Objectif", color: "#C9C2FF" },
  mission: { label: "Mission", color: "#8DB8FF" },
  formation: { label: "Formation", color: "#6BE39B" },
};

const card = "rounded-[22px] border border-[#1C2443] bg-[#0F1428]";

export function MesObjectifsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [prep, setPrep] = useState("");
  const [prepOpen, setPrepOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= 1024);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    void fetch("/api/dashboard/salarie/objectifs")
      .then((res) => res.json())
      .then((json: { items?: Item[]; interview_prep?: string | null }) => {
        setItems(json.items ?? []);
        setPrep(json.interview_prep ?? "");
      });
  }, []);

  const grouped = useMemo(() => {
    return {
      update: items.filter((row) => row.ui_status === "needs_update" || row.ui_status === "needs_clarification"),
      progress: items.filter((row) => row.ui_status === "in_progress"),
      done: items.filter((row) => row.ui_status === "completed"),
    };
  }, [items]);

  const selectedItem = items.find((row) => row.id === selected) ?? grouped.update[0] ?? grouped.progress[0] ?? null;

  const openItem = (item: Item) => {
    if (item.kind === "formation") {
      router.push(item.formation_id ? `/dashboard/salarie/formations/${item.formation_id}` : "/dashboard/salarie/formations");
      return;
    }
    if (wide) setSelected(item.id);
    else router.push(`/dashboard/salarie/objectifs/${item.id}`);
  };

  const savePrep = async () => {
    await fetch("/api/dashboard/salarie/objectifs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interview_prep: prep }),
    });
    setPrepOpen(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8" style={{ background: "#070B18" }}>
      <h1 className="text-3xl font-extrabold text-white">Mes objectifs</h1>
      <p className="mt-2 text-sm text-white/55">Ce que vous avez décidé avec votre entreprise, et où vous en êtes.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile tone="amber" value={String(grouped.update.length)} label="À mettre à jour" sub="votre point du mois" />
        <Tile
          tone="violet"
          value={String(grouped.progress.length)}
          label="En cours"
          sub={`${grouped.progress.filter((i) => i.kind === "objective").length} objectif${grouped.progress.filter((i) => i.kind === "objective").length > 1 ? "s" : ""} · ${grouped.progress.filter((i) => i.kind === "mission").length} mission · ${grouped.progress.filter((i) => i.kind === "formation").length} formation`}
        />
        <Tile tone="green" value={String(grouped.done.length)} label="Terminés" sub="ce trimestre" />
        <button type="button" onClick={() => setPrepOpen(true)} className={cn(card, "p-4 text-left")}>
          <p className="text-xs font-semibold text-white/45">Prochain entretien</p>
          <p className="mt-2 font-extrabold text-white">Notez ce que vous voulez aborder →</p>
        </button>
      </div>

      <div className={cn("mt-8 grid gap-6", wide && selectedItem ? "lg:grid-cols-[1.2fr_0.8fr]" : "")}>
        <div className="space-y-8">
          <Group title="À mettre à jour" hint="votre point mensuel est attendu">
            {grouped.update.map((item) => (
              <ObjectifCard key={item.id} item={item} onOpen={() => openItem(item)} />
            ))}
            {grouped.update.length === 0 ? <p className="text-sm text-white/40">Rien à mettre à jour.</p> : null}
          </Group>
          <Group title="En cours">
            {grouped.progress.map((item) => (
              <ObjectifCard key={item.id} item={item} onOpen={() => openItem(item)} />
            ))}
          </Group>
          <Group title="Terminés" hint={`${grouped.done.length} ce trimestre`}>
            {grouped.done.map((item) => (
              <Link
                key={item.id}
                href={`/dashboard/salarie/objectifs/${item.id}`}
                className="flex items-center justify-between py-2 text-sm text-white/70"
              >
                <span>✓ {KIND[item.kind].label} · {item.title}</span>
                <span className="text-white/40">{item.due_date ? new Date(item.due_date).toLocaleDateString("fr-FR") : ""}</span>
              </Link>
            ))}
          </Group>
        </div>
        {wide && selectedItem && selectedItem.kind !== "formation" ? (
          <aside className={cn(card, "h-fit p-5")}>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: KIND[selectedItem.kind].color }}>
              {KIND[selectedItem.kind].label}
            </p>
            <h2 className="mt-2 text-lg font-extrabold text-white">{selectedItem.title}</h2>
            <p className="mt-2 text-sm text-white/55">{selectedItem.measure_line || "À préciser avec votre manager"}</p>
            <Link
              href={`/dashboard/salarie/objectifs/${selectedItem.id}`}
              className="mt-4 inline-flex h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#070B18]"
            >
              Ouvrir la fiche
            </Link>
          </aside>
        ) : null}
      </div>

      {prepOpen ? (
        <div className="fixed inset-0 z-[200] grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-[#0F1428] p-6">
            <h2 className="text-lg font-extrabold text-white">Préparer votre entretien</h2>
            <textarea
              value={prep}
              onChange={(event) => setPrep(event.target.value)}
              rows={5}
              placeholder="Ce que vous voulez aborder…"
              className="mt-3 w-full rounded-2xl border border-[#1C2443] bg-[#151C3A] px-3 py-2 text-sm text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setPrepOpen(false)} className="h-11 px-4 text-sm text-white/60">
                Annuler
              </button>
              <button type="button" onClick={() => void savePrep()} className="h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white">
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Tile({ tone, value, label, sub }: { tone: "amber" | "violet" | "green"; value: string; label: string; sub: string }) {
  const color = tone === "amber" ? "#F2CF6B" : tone === "green" ? "#6BE39B" : "#C9C2FF";
  return (
    <article className={cn(card, "p-4")}>
      <p className="text-3xl font-extrabold" style={{ color }}>{value}</p>
      <p className="mt-1 font-semibold text-white">{label}</p>
      <p className="text-xs text-white/45">{sub}</p>
    </article>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-end gap-2">
        <h2 className="text-lg font-extrabold text-white">{title}</h2>
        {hint ? <p className="text-xs text-white/40">{hint}</p> : null}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function ObjectifCard({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const kind = KIND[item.kind] ?? KIND.objective;
  const bar =
    item.kind === "formation" ? "#6BE39B" : item.kind === "mission" ? "#8DB8FF" : "#6E5BFF";
  const cta =
    item.ui_status === "needs_update"
      ? "Mettre à jour"
      : item.kind === "formation"
        ? "Continuer →"
        : item.kind === "mission"
          ? "Ajouter une preuve"
          : "Mettre à jour";
  return (
    <article className={cn(card, "p-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ color: kind.color, background: "#151C3A" }}>
            {kind.label}
          </span>
          {item.ui_status === "needs_update" ? (
            <span className="rounded-full bg-[#F2CF6B]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F2CF6B]">À mettre à jour</span>
          ) : item.ui_status === "needs_clarification" ? (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/50">À préciser avec votre manager</span>
          ) : (
            <span className="rounded-full bg-[#151C3A] px-2.5 py-1 text-[11px] font-semibold text-white/55">En cours</span>
          )}
        </div>
        {item.due_date ? (
          <p className="text-xs text-white/40">avant le {new Date(item.due_date).toLocaleDateString("fr-FR")}</p>
        ) : null}
      </div>
      <h3 className="mt-3 text-lg font-extrabold text-white">{item.title}</h3>
      {item.ui_status === "needs_clarification" ? (
        <p className="mt-1 text-sm text-white/45">Pas encore d&apos;indicateur — à préciser avec votre manager.</p>
      ) : (
        <p className="mt-1 text-sm text-white/55">{item.measure_line}</p>
      )}
      {item.progress_pct != null ? (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-[#151C3A]">
            <div className="h-full rounded-full" style={{ width: `${item.progress_pct}%`, background: bar }} />
          </div>
          <p className="mt-1 text-right text-xs font-semibold text-white/45">{item.progress_pct} %</p>
        </div>
      ) : null}
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "mt-3 h-10 rounded-full px-4 text-sm font-semibold",
          item.ui_status === "needs_update" ? "bg-white text-[#070B18]" : "border border-[#1C2443] text-white",
        )}
      >
        {cta}
      </button>
    </article>
  );
}
