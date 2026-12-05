"use client";

import { useEffect, useState } from "react";
import { formatEuro } from "@/lib/money/format-euro";

export function InvoicePreviewModal({
  orgId,
  invoiceId,
  number,
  amountCents,
  objectLabel,
  onClose,
}: {
  orgId: string;
  invoiceId: string;
  number: string | null;
  amountCents: number;
  objectLabel: string;
  onClose: () => void;
}) {
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/super/comptes-clients/${orgId}/invoices/${invoiceId}/preview`,
        );
        const json = (await res.json()) as { html?: string | null; error?: string };
        if (!res.ok) throw new Error(json.error || "Aperçu de la facture impossible");
        if (!cancelled) setHtml(json.html || "<p>Aperçu indisponible.</p>");
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Aperçu de la facture impossible");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, invoiceId]);

  async function sendInvoice() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${orgId}/invoices/${invoiceId}/send`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string; to?: string };
      if (!res.ok) throw new Error(json.error || "Envoi impossible");
      setSentTo(json.to ?? "destinataire");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  }

  const pdfHref = `/api/super/comptes-clients/${orgId}/invoices/${invoiceId}/pdf`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex h-[min(92vh,960px)] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-[#1A2340] bg-[#111831] text-[#F4F7FF] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1A2340] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A93AE]">Facture</p>
            <h2 className="text-lg font-extrabold">{number || "Facture"}</h2>
            <p className="mt-1 text-sm text-[#C9D2E8]">
              {objectLabel}
              {amountCents > 0 ? ` · ${formatEuro(amountCents)} TTC` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-[#8A93AE]">
            Fermer
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[#0B1122] p-4">
          {html ? (
            <iframe
              title="Aperçu facture"
              className="h-[min(1200px,calc(92vh-180px))] w-full rounded-2xl bg-white"
              style={{ colorScheme: "light", backgroundColor: "#fff" }}
              srcDoc={html}
            />
          ) : (
            <p className="p-8 text-sm text-[#8A93AE]">
              {busy ? "Chargement de la facture…" : error || "Aperçu indisponible."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1A2340] px-6 py-4">
          {error ? <p className="mr-auto text-sm text-[#FF8A80]">{error}</p> : null}
          {sentTo ? <p className="mr-auto text-sm text-[#6BE39B]">Envoyée à {sentTo}.</p> : null}
          <a
            href={pdfHref}
            className="rounded-full border border-[#26304F] px-4 py-2 text-sm font-semibold text-[#C9D2E8]"
          >
            Télécharger PDF
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendInvoice()}
            className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {sentTo ? "Renvoyer" : "Envoyer"}
          </button>
        </div>
      </div>
    </div>
  );
}
