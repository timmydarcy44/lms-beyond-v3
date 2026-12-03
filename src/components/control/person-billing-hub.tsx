"use client";

import { useEffect, useMemo, useState } from "react";
import { IssueInvoicePanel } from "@/components/control/issue-invoice-panel";
import type { BuyerKind } from "@/lib/billing/installments";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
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
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function PersonBillingHub({
  personId,
  party,
  email,
  defaultBuyerKind,
}: {
  personId: string;
  party: "btoc" | "expert";
  email?: string | null;
  defaultBuyerKind: BuyerKind;
}) {
  const [documents, setDocuments] = useState<ClientDocumentRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteToInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ClientDocKind>("all");
  const [issueOpen, setIssueOpen] = useState(false);

  async function load() {
    setLoading(true);
    const qs = new URLSearchParams({ party });
    if (email) qs.set("email", email);
    const res = await fetch(`/api/super/personnes/${personId}/billing?${qs.toString()}`);
    const json = (await res.json().catch(() => ({}))) as {
      documents?: ClientDocumentRow[];
      quotes?: QuoteToInvoice[];
      error?: string;
    };
    if (!res.ok) {
      setError(json.error || "Impossible de charger les documents.");
      setLoading(false);
      return;
    }
    setDocuments(json.documents ?? []);
    setQuotes(json.quotes ?? []);
    setError(null);
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personId, party, email]);

  const visible = useMemo(
    () => (filter === "all" ? documents : documents.filter((row) => row.kind === filter)),
    [documents, filter],
  );

  const counts = useMemo(
    () => ({
      all: documents.length,
      devis: documents.filter((r) => r.kind === "devis").length,
      convention: documents.filter((r) => r.kind === "convention").length,
      invoice: documents.filter((r) => r.kind === "invoice").length,
    }),
    [documents],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === item.id
                ? "bg-[#6E5BFF] text-white"
                : "border border-[#26304F] text-[#C9D2E8]"
            }`}
          >
            {item.label} ({counts[item.id]})
          </button>
        ))}
        <button
          type="button"
          onClick={() => setIssueOpen(true)}
          className="ml-auto rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
        >
          Éditer une facture
        </button>
      </div>
      {loading ? (
        <p className="text-sm text-[#8A93AE]">Chargement des documents…</p>
      ) : error ? (
        <p className="text-sm text-[#FF8A80]">{error}</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-[#8A93AE]">
          Aucun {filter === "all" ? "document" : FILTERS.find((item) => item.id === filter)?.label.toLowerCase()}.{" "}
          {quotes.length ? `${quotes.length} devis prêt(s) à facturer.` : "Créez d’abord un devis."}
        </p>
      ) : (
        <ul className="divide-y divide-[#1A2340] overflow-hidden rounded-[24px] border border-[#1A2340] bg-[#0B1122]">
          {visible.map((row) => (
            <li key={`${row.kind}-${row.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  {clientDocLabel(row.kind)}
                  {row.number ? ` ${row.number}` : ""}
                </p>
                <p className="text-xs text-[#8A93AE]">
                  {row.courseTitle} · {shortDate(row.issuedAt)}
                  {row.amountHtCents != null ? ` · ${formatEuro(row.amountHtCents)} TTC` : ""}
                </p>
              </div>
              {row.href && row.href !== "#" ? (
                <a
                  href={row.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-[#8DB8FF]"
                >
                  Ouvrir
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {issueOpen ? (
        <IssueInvoicePanel
          personId={personId}
          party={party}
          personEmail={email}
          defaultBuyerKind={defaultBuyerKind}
          onClose={() => {
            setIssueOpen(false);
            void load();
          }}
        />
      ) : null}
    </div>
  );
}
