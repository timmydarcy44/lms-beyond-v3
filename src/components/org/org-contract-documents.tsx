"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  clientDocLabel,
  type ClientDocKind,
  type ClientDocumentRow,
} from "@/lib/entreprise/contract-documents";
import { formatEuro } from "@/lib/money/format-euro";

const FILTERS: Array<{ id: "all" | ClientDocKind; label: string }> = [
  { id: "all", label: "Tous" },
  { id: "devis", label: "Devis" },
  { id: "convention", label: "Conventions" },
  { id: "invoice", label: "Factures" },
];

function shortDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function OrgContractDocuments() {
  const [rows, setRows] = useState<ClientDocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ClientDocKind>("all");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const res = await fetch("/api/dashboard/entreprise/documents");
      const json = (await res.json().catch(() => ({}))) as {
        documents?: ClientDocumentRow[];
        error?: string;
      };
      if (cancelled) return;
      if (!res.ok) {
        setError(json.error || "Impossible de charger les documents.");
        setLoading(false);
        return;
      }
      setRows(json.documents ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(
    () => (filter === "all" ? rows : rows.filter((row) => row.kind === filter)),
    [rows, filter],
  );

  const counts = useMemo(
    () => ({
      all: rows.length,
      devis: rows.filter((r) => r.kind === "devis").length,
      convention: rows.filter((r) => r.kind === "convention").length,
      invoice: rows.filter((r) => r.kind === "invoice").length,
    }),
    [rows],
  );

  if (loading) return <p className="text-sm text-[#5B6380]">Chargement des documents…</p>;
  if (error) return <p className="text-sm font-semibold text-[#B42318]">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              filter === item.id
                ? "bg-[#0E1230] text-white"
                : "bg-white text-[#5B6380] hover:bg-[#F4F3FA]"
            }`}
          >
            {item.label}
            <span className="ml-2 text-xs opacity-70">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-[32px] bg-white p-8 text-sm text-[#5B6380]">
          {filter === "all"
            ? "Aucun devis, convention ou facture transmis pour le moment."
            : `Aucun document dans « ${FILTERS.find((f) => f.id === filter)?.label} ».`}
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((row) => (
            <li key={`${row.kind}-${row.id}`}>
              <a
                href={row.href}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-white px-5 py-4 hover:bg-[#F4F3FA]"
              >
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6E5BFF]">
                    {clientDocLabel(row.kind)}
                    {row.number ? ` · ${row.number}` : ""}
                  </p>
                  <p className="mt-1 text-[16px] font-extrabold text-[#0E1230]">{row.courseTitle}</p>
                  {shortDate(row.issuedAt) ? (
                    <p className="mt-1 text-sm text-[#5B6380]">{shortDate(row.issuedAt)}</p>
                  ) : null}
                </div>
                <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#0E1230]">
                  {row.amountHtCents != null ? (
                    <span className="text-[#5B6380]">{formatEuro(row.amountHtCents)} HT</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F1] px-3 py-1.5">
                    <Download className="h-4 w-4" /> PDF
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
