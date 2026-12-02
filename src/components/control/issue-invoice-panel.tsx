"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatEuro } from "@/lib/money/format-euro";
import { Field, SidePanel, fieldClass } from "./chrome";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";

export function IssueInvoicePanel({
  orgId,
  trainingCourseId = null,
  preselectedDossierId = null,
  onClose,
}: {
  orgId: string;
  trainingCourseId?: string | null;
  preselectedDossierId?: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteToInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [dossierId, setDossierId] = useState(preselectedDossierId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneNumber, setDoneNumber] = useState<string | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const qs = trainingCourseId
        ? `?training_course_id=${encodeURIComponent(trainingCourseId)}`
        : "";
      const res = await fetch(`/api/super/comptes-clients/${orgId}/invoices${qs}`);
      const json = (await res.json().catch(() => ({}))) as {
        quotes?: QuoteToInvoice[];
        error?: string;
      };
      if (cancelled) return;
      if (!res.ok) {
        setError(json.error || "Impossible de charger les devis.");
        setLoading(false);
        return;
      }
      const list = json.quotes ?? [];
      setQuotes(list);
      setDossierId((current) => {
        if (current && list.some((row) => row.dossierId === current)) return current;
        const firstReady = list.find((row) => row.canIssue);
        return firstReady?.dossierId ?? list[0]?.dossierId ?? "";
      });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, trainingCourseId]);

  const selected = useMemo(
    () => quotes.find((row) => row.dossierId === dossierId) ?? null,
    [quotes, dossierId],
  );

  async function submit() {
    if (!selected?.canIssue) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${orgId}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: selected.dossierId }),
      });
      const json = (await res.json()) as {
        error?: string;
        invoice?: { id: string; number: string };
      };
      if (!res.ok || !json.invoice) throw new Error(json.error || "Émission impossible");
      setDoneNumber(json.invoice.number);
      setInvoiceId(json.invoice.id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Émission impossible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SidePanel title="Transformer un devis en facture" onClose={onClose}>
      {doneNumber && invoiceId ? (
        <div className="space-y-4">
          <p className="text-sm text-[#6BE39B]">Facture {doneNumber} émise à partir du devis.</p>
          <a
            className="inline-flex rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
            href={`/api/super/comptes-clients/${orgId}/invoices/${invoiceId}/pdf`}
          >
            Télécharger le PDF
          </a>
        </div>
      ) : loading ? (
        <p className="text-sm text-[#8A93AE]">Chargement des devis…</p>
      ) : quotes.length === 0 ? (
        <p className="text-sm text-[#8A93AE]">
          Aucun devis sur ce compte. Créez d’abord un devis, puis envoyez la convention.
        </p>
      ) : (
        <div className="space-y-3">
          <Field label="Devis">
            <select
              className={fieldClass}
              value={dossierId}
              onChange={(e) => setDossierId(e.target.value)}
            >
              {quotes.map((row) => (
                <option key={row.dossierId} value={row.dossierId}>
                  {(row.quoteNumber || "Devis") + " — " + row.courseTitle}
                </option>
              ))}
            </select>
          </Field>
          {selected ? (
            <div className="rounded-2xl border border-[#26304F] bg-[#0B1122] p-3 text-sm">
              <p className="font-semibold text-[#F4F7FF]">{selected.courseTitle}</p>
              {selected.quoteNumber ? (
                <p className="mt-1 text-[#8A93AE]">N° {selected.quoteNumber}</p>
              ) : null}
              <p className="mt-2 text-[#F4F7FF]">{formatEuro(selected.amountHtCents)} HT</p>
              <p className="text-[#8A93AE]">
                TVA {formatEuro(selected.amountTvaCents)} · TTC {formatEuro(selected.amountTtcCents)}
              </p>
              {selected.conventionSentAt ? (
                <p className="mt-2 text-xs text-[#6BE39B]">
                  Convention envoyée le{" "}
                  {new Date(selected.conventionSentAt).toLocaleDateString("fr-FR")}
                </p>
              ) : (
                <p className="mt-2 text-xs text-[#F2CF6B]">Convention pas encore envoyée.</p>
              )}
              {selected.blockedReason ? (
                <p className="mt-2 text-xs text-[#FF8A80]">{selected.blockedReason}</p>
              ) : null}
            </div>
          ) : null}
          {error ? <p className="text-sm text-[#FF8A80]">{error}</p> : null}
          <button
            type="button"
            disabled={busy || !selected?.canIssue}
            onClick={() => void submit()}
            className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Émission…" : "Transformer en facture"}
          </button>
        </div>
      )}
    </SidePanel>
  );
}
