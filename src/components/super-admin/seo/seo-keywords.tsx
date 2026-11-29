"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { KeywordBoardPayload } from "@/lib/seo/keyword-board";
import { seoClusterLabel, type SeoCluster } from "@/lib/seo/keyword-strategy";

type FilterId = "all" | "p1" | "p2" | "beyond" | "targets" | "gaps" | "cfa_local" | "of_national" | "cursus";

function formatCount(value: number) {
  return new Intl.NumberFormat("fr-FR").format(value);
}

function formatPos(value: number | null) {
  if (value == null) return "—";
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

function bandLabel(band: "p1" | "p2" | "beyond") {
  if (band === "p1") return "Page 1";
  if (band === "p2") return "Page 2";
  return "Au-delà";
}

export function SeoKeywords({
  board,
  onEditPage,
  onConnectGsc,
}: {
  board: KeywordBoardPayload | null;
  onEditPage: (path: string) => void;
  onConnectGsc: () => void;
}) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [q, setQ] = useState("");

  const rows = board?.rows ?? [];
  const targets = board?.targets ?? [];
  const missing = targets.filter((item) => !item.found);
  const listed = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !row.query.toLowerCase().includes(needle) && !row.page.toLowerCase().includes(needle)) {
        return false;
      }
      if (filter === "p1") return row.band === "p1";
      if (filter === "p2") return row.band === "p2";
      if (filter === "beyond") return row.band === "beyond";
      if (filter === "targets") return row.isTarget;
      if (filter === "gaps") return false;
      if (filter === "cfa_local" || filter === "of_national" || filter === "cursus") return row.cluster === filter;
      return true;
    });
  }, [rows, filter, q]);

  if (!board?.configured) {
    return (
      <div className="rounded-[20px] border border-[#1A2340] bg-[#111831] p-8">
        <h2 className="text-lg font-semibold text-[#EEF1F8]">Mots-clés Search Console</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#AEB6CC]">
          Connectez Google Search Console pour voir les requêtes, le ranking moyen, les impressions et les clics, croisés
          avec la stratégie (CFA Caen, OF national, cursus).
        </p>
        <button
          type="button"
          onClick={onConnectGsc}
          className="mt-6 h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white"
        >
          Brancher Search Console
        </button>
      </div>
    );
  }

  const pills: Array<{ id: FilterId; label: string }> = [
    { id: "all", label: `Toutes (${rows.length})` },
    { id: "p1", label: "Page 1" },
    { id: "p2", label: "Page 2" },
    { id: "beyond", label: "Au-delà" },
    { id: "targets", label: "Cibles stratégie" },
    { id: "gaps", label: `Absents (${missing.length})` },
    { id: "cfa_local", label: seoClusterLabel("cfa_local") },
    { id: "of_national", label: seoClusterLabel("of_national") },
    { id: "cursus", label: seoClusterLabel("cursus") },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-[#AEB6CC]">
        Fenêtre GSC {board.window.start} → {board.window.end} (latence ~3 jours). Ranking = position moyenne pondérée par
        les impressions. Google ne remonte pas les requêtes à 0 impression.
      </p>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Requêtes vues" value={formatCount(rows.length)} />
        <Stat label="Cibles stratégie détectées" value={`${targets.filter((t) => t.found).length} / ${targets.length}`} />
        <Stat label="Cibles sans donnée GSC" value={formatCount(missing.length)} />
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {pills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filter === pill.id ? "bg-[#6E5BFF] text-white" : "bg-[#111831] text-[#AEB6CC]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Filtrer une requête ou une page…"
          className="h-9 w-full rounded-full border border-[#1A2340] bg-[#111831] px-4 text-sm text-[#EEF1F8] outline-none placeholder:text-[#5D6785] focus:border-[#6E5BFF] sm:w-72"
        />
      </div>

      {filter === "gaps" ? (
        <div className="overflow-x-auto rounded-[20px] border border-[#1A2340] bg-[#111831]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-[#5D6785]">
              <tr className="border-b border-[#1A2340]">
                <th className="px-4 py-3 font-medium">Mot-clé cible</th>
                <th className="py-3 font-medium">Cluster</th>
                <th className="py-3 font-medium">Page prévue</th>
                <th className="w-8 py-3" />
              </tr>
            </thead>
            <tbody>
              {missing.map((item) => (
                <tr
                  key={item.prefix + item.keyword}
                  className="cursor-pointer border-b border-[#1A2340] last:border-0 hover:bg-[#161B3A]"
                  onClick={() => onEditPage(item.prefix)}
                >
                  <td className="px-4 py-3 font-medium text-[#EEF1F8]">{item.keyword}</td>
                  <td className="py-3 text-[#AEB6CC]">{seoClusterLabel(item.cluster as SeoCluster)}</td>
                  <td className="py-3 text-[#5D6785]">{item.prefix}</td>
                  <td className="py-3 text-[#5D6785]">
                    <ChevronRight className="ml-auto h-4 w-4" />
                  </td>
                </tr>
              ))}
              {missing.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#5D6785]">
                    Toutes les cibles stratégiques apparaissent déjà dans Search Console.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[20px] border border-[#1A2340] bg-[#111831]">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="text-[#5D6785]">
              <tr className="border-b border-[#1A2340]">
                <th className="px-4 py-3 font-medium">Requête</th>
                <th className="py-3 font-medium">Ranking</th>
                <th className="py-3 text-right font-medium">Impressions</th>
                <th className="py-3 text-right font-medium">Clics</th>
                <th className="py-3 text-right font-medium">CTR</th>
                <th className="py-3 font-medium">Page</th>
                <th className="w-8 py-3" />
              </tr>
            </thead>
            <tbody>
              {listed.map((row) => (
                <tr
                  key={row.query}
                  className="cursor-pointer border-b border-[#1A2340] last:border-0 hover:bg-[#161B3A]"
                  onClick={() => onEditPage(row.page)}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#EEF1F8]">{row.query}</p>
                    <p className="text-[11px] text-[#5D6785]">
                      {row.clusterLabel}
                      {row.isTarget ? " · cible stratégie" : ""}
                    </p>
                  </td>
                  <td className="py-3">
                    <span className="tabular-nums text-[#EEF1F8]">{formatPos(row.position)}</span>
                    <span className="ml-2 text-[11px] text-[#5D6785]">{bandLabel(row.band)}</span>
                    {row.positionDelta != null ? (
                      <p className={`text-[11px] ${row.positionDelta <= 0 ? "text-[#1F9D57]" : "text-[#D6334A]"}`}>
                        {row.positionDelta <= 0 ? "" : "+"}
                        {formatPos(row.positionDelta)} vs 28 j. préc.
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 text-right tabular-nums text-[#AEB6CC]">{formatCount(row.impressions)}</td>
                  <td className="py-3 text-right tabular-nums text-[#AEB6CC]">{formatCount(row.clicks)}</td>
                  <td className="py-3 text-right tabular-nums text-[#AEB6CC]">{row.ctr.toLocaleString("fr-FR")} %</td>
                  <td className="py-3 text-xs text-[#5D6785]">{row.page}</td>
                  <td className="py-3 text-[#5D6785]">
                    <ChevronRight className="ml-auto h-4 w-4" />
                  </td>
                </tr>
              ))}
              {listed.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#5D6785]">
                    Aucune requête pour ce filtre. Synchronisez Search Console depuis la vue d’ensemble si le tableau est
                    vide.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-[#1A2340] bg-[#111831] p-5">
      <p className="text-xs text-[#5D6785]">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-[#EEF1F8]">{value}</p>
    </div>
  );
}
