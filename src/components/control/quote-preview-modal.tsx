"use client";

import { useEffect, useState } from "react";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import { formatEuro } from "@/lib/money/format-euro";

export function QuotePreviewModal({
  orgId,
  quote,
  onClose,
  onConvertToInvoice,
  onCreated,
}: {
  orgId: string;
  quote: QuoteToInvoice;
  onClose: () => void;
  onConvertToInvoice: () => void;
  onCreated?: (quotes: QuoteToInvoice[]) => void;
}) {
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [created, setCreated] = useState(quote.hasDevis);

  useEffect(() => {
    setCreated(quote.hasDevis);
  }, [quote.hasDevis]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/super/comptes-clients/${orgId}/quotes/preview?dossierId=${encodeURIComponent(quote.dossierId)}`,
        );
        const json = (await res.json()) as { html?: string | null; error?: string };
        if (!res.ok) throw new Error(json.error || "Aperçu du devis impossible");
        if (!cancelled) setHtml(json.html || "<p>Aperçu indisponible.</p>");
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Aperçu du devis impossible");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, quote.dossierId]);

  async function createQuote() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${orgId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: quote.dossierId }),
      });
      const json = (await res.json()) as { error?: string; quotes?: QuoteToInvoice[] };
      if (!res.ok) throw new Error(json.error || "Création du devis impossible");
      setCreated(true);
      if (json.quotes) onCreated?.(json.quotes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Création du devis impossible");
    } finally {
      setBusy(false);
    }
  }

  async function sendQuote() {
    if (!created) {
      await createQuote();
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/super-admin/crm/formation-dossiers/${quote.dossierId}/documents/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "devis",
            to: quote.contactEmail || undefined,
          }),
        },
      );
      const json = (await res.json()) as { error?: string; sent_to?: string[] };
      if (!res.ok) throw new Error(json.error || "Envoi impossible");
      setSentTo((json.sent_to ?? []).join(", ") || quote.contactEmail || "destinataire");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  }

  const amount = quote.amountTtcCents || quote.amountHtCents;
  const pdfHref = `/api/super/comptes-clients/${orgId}/quotes/pdf?dossierId=${encodeURIComponent(quote.dossierId)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex h-[min(92vh,960px)] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-[#1A2340] bg-[#111831] text-[#F4F7FF] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1A2340] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A93AE]">Devis</p>
            <h2 className="text-lg font-extrabold">{quote.quoteNumber || "Devis"}</h2>
            <p className="mt-1 text-sm text-[#C9D2E8]">
              {quote.courseTitle}
              {amount > 0 ? ` · ${formatEuro(amount)} TTC` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-[#8A93AE]">
            Fermer
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[#0B1122] p-4">
          {html ? (
            <iframe
              title="Aperçu devis"
              className="h-[min(1200px,calc(92vh-180px))] w-full rounded-2xl bg-white"
              style={{ colorScheme: "light", backgroundColor: "#fff" }}
              srcDoc={html}
            />
          ) : (
            <p className="p-8 text-sm text-[#8A93AE]">{busy ? "Chargement du devis…" : error || "Aperçu indisponible."}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1A2340] px-6 py-4">
          {error ? <p className="mr-auto text-sm text-[#FF8A80]">{error}</p> : null}
          {sentTo ? <p className="mr-auto text-sm text-[#6BE39B]">Envoyé à {sentTo}.</p> : null}
          {!created ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void createQuote()}
              className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Création…" : "Créer le devis"}
            </button>
          ) : null}
          <a
            href={pdfHref}
            className="rounded-full border border-[#26304F] px-4 py-2 text-sm font-semibold text-[#C9D2E8]"
          >
            Télécharger PDF
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendQuote()}
            className="rounded-full border border-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && !html ? "Chargement…" : sentTo ? "Renvoyer" : "Envoyer"}
          </button>
          <button
            type="button"
            disabled={busy || !created}
            onClick={onConvertToInvoice}
            className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Transformer en facture
          </button>
        </div>
      </div>
    </div>
  );
}
