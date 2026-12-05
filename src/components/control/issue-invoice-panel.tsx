"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { parseHtEurosToCents } from "@/lib/billing/amounts";
import {
  installmentLabel,
  quoteIssueGate,
  type BuyerKind,
  type PaymentMode,
} from "@/lib/billing/installments";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import { formatEuro } from "@/lib/money/format-euro";
import { Field, fieldClass } from "./chrome";

export function IssueInvoicePanel({
  orgId = null,
  personId = null,
  party = "btoc",
  personEmail = null,
  trainingCourseId = null,
  preselectedDossierId = null,
  defaultBuyerKind = "professionnel",
  onClose,
}: {
  orgId?: string | null;
  personId?: string | null;
  party?: "btoc" | "expert";
  personEmail?: string | null;
  trainingCourseId?: string | null;
  preselectedDossierId?: string | null;
  defaultBuyerKind?: BuyerKind;
  onClose: () => void;
}) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteToInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [dossierId, setDossierId] = useState(preselectedDossierId ?? "");
  const [buyerKind, setBuyerKind] = useState<BuyerKind>(defaultBuyerKind);
  const [mode, setMode] = useState<PaymentMode>(defaultBuyerKind === "particulier" ? "deposit" : "full");
  const [depositEuros, setDepositEuros] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewKind, setPreviewKind] = useState<"devis" | "facture">("facture");
  const [doneNumber, setDoneNumber] = useState<string | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function loadQuotes() {
    setLoading(true);
    const url = personId
      ? `/api/super/personnes/${personId}/billing?party=${party}${personEmail ? `&email=${encodeURIComponent(personEmail)}` : ""}`
      : `/api/super/comptes-clients/${orgId}/invoices${
          trainingCourseId ? `?training_course_id=${encodeURIComponent(trainingCourseId)}` : ""
        }`;
    const res = await fetch(url);
    const json = (await res.json().catch(() => ({}))) as {
      quotes?: QuoteToInvoice[];
      error?: string;
    };
    if (!res.ok) {
      setError(json.error || "Impossible de charger les devis.");
      setLoading(false);
      return;
    }
    const list = json.quotes ?? [];
    setQuotes(list);
    setDossierId((current) => {
      if (current && list.some((row) => row.dossierId === current)) return current;
      return list[0]?.dossierId ?? "";
    });
    setLoading(false);
  }

  useEffect(() => {
    void loadQuotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on identity only
  }, [orgId, personId, party, personEmail, trainingCourseId]);

  const selected = useMemo(
    () => quotes.find((row) => row.dossierId === dossierId) ?? null,
    [quotes, dossierId],
  );

  const targetOrgId = selected?.orgId || orgId;

  const depositHtCents = useMemo(() => {
    if (mode !== "deposit") return null;
    const parsed = parseHtEurosToCents(depositEuros);
    if (parsed) return parsed;
    if (selected?.amountHtCents) return Math.round(selected.amountHtCents * 0.3);
    return null;
  }, [mode, depositEuros, selected?.amountHtCents]);

  const gate = useMemo(() => {
    if (!selected) return null;
    return quoteIssueGate({
      hasDevis: selected.hasDevis,
      conventionSentAt: selected.conventionSentAt,
      amountHtCents: selected.amountHtCents,
      amountTvaCents: selected.amountTvaCents,
      amountTtcCents: selected.amountTtcCents,
      billedHtCents: selected.billedHtCents,
      buyerKind,
      mode,
      depositHtCents,
    });
  }, [selected, buyerKind, mode, depositHtCents]);

  async function loadQuotePreview(nextOrgId: string, nextDossierId: string) {
    const res = await fetch(
      `/api/super/comptes-clients/${nextOrgId}/quotes/preview?dossierId=${encodeURIComponent(nextDossierId)}`,
    );
    const json = (await res.json()) as { html?: string | null; error?: string };
    if (!res.ok) throw new Error(json.error || "Aperçu du devis impossible");
    setPreviewKind("devis");
    setPreviewHtml(json.html || "<p>Aperçu indisponible.</p>");
  }

  async function createQuote() {
    if (!selected || !targetOrgId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${targetOrgId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: selected.dossierId }),
      });
      const json = (await res.json()) as { error?: string; quotes?: QuoteToInvoice[] };
      if (!res.ok) throw new Error(json.error || "Création du devis impossible");
      if (json.quotes) {
        setQuotes(json.quotes);
      } else {
        await loadQuotes();
      }
      await loadQuotePreview(targetOrgId, selected.dossierId);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Création du devis impossible");
    } finally {
      setBusy(false);
    }
  }

  async function loadPreview() {
    if (!selected || !gate?.canIssue || !targetOrgId) return;
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        dossierId: selected.dossierId,
        buyerKind,
        mode,
      });
      if (depositHtCents) params.set("depositHtCents", String(depositHtCents));
      const res = await fetch(
        `/api/super/comptes-clients/${targetOrgId}/invoices/preview?${params.toString()}`,
      );
      const json = (await res.json()) as { html?: string | null; error?: string };
      if (!res.ok) throw new Error(json.error || "Aperçu impossible");
      setPreviewKind("facture");
      setPreviewHtml(json.html || "<p>Aperçu indisponible.</p>");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Aperçu impossible");
    } finally {
      setBusy(false);
    }
  }

  async function createInvoice() {
    if (!selected || !gate?.canIssue || !targetOrgId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${targetOrgId}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dossierId: selected.dossierId,
          buyerKind,
          mode,
          depositHtCents,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        invoice?: { id: string; number: string };
      };
      if (!res.ok || !json.invoice) throw new Error(json.error || "Création impossible");
      setDoneNumber(json.invoice.number);
      setInvoiceId(json.invoice.id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Création impossible");
    } finally {
      setBusy(false);
    }
  }

  async function sendInvoice() {
    if (!invoiceId || !targetOrgId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${targetOrgId}/invoices/${invoiceId}/send`, {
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

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50">
      <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden border-l border-[#1A2340] bg-[#111831] text-[#F4F7FF]">
        <div className="flex items-center justify-between border-b border-[#1A2340] px-6 py-4">
          <h2 className="text-lg font-extrabold">Créer une facture</h2>
          <button type="button" onClick={onClose} className="text-sm text-[#8A93AE]">
            Fermer
          </button>
        </div>
        <div className="grid min-h-0 flex-1 gap-0 overflow-hidden lg:grid-cols-[320px_1fr]">
          <div className="space-y-3 overflow-auto border-r border-[#1A2340] p-5">
            {doneNumber && invoiceId && targetOrgId ? (
              <div className="space-y-4">
                <p className="text-sm text-[#6BE39B]">
                  Facture {doneNumber} créée. CA comptabilisé :{" "}
                  {gate?.installment ? formatEuro(gate.installment.ttcCents) : ""} TTC.
                </p>
                <a
                  className="inline-flex rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
                  href={`/api/super/comptes-clients/${targetOrgId}/invoices/${invoiceId}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Voir le PDF
                </a>
                {sentTo ? (
                  <p className="text-sm text-[#6BE39B]">Envoyée à {sentTo}.</p>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendInvoice()}
                    className="rounded-full border border-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? "Envoi…" : "Envoyer au client"}
                  </button>
                )}
              </div>
            ) : loading ? (
              <p className="text-sm text-[#8A93AE]">Chargement des devis…</p>
            ) : quotes.length === 0 ? (
              <p className="text-sm text-[#8A93AE]">
                Aucune formation assignée sur ce compte. Assignez d’abord la formation.
              </p>
            ) : (
              <>
                <Field label="Devis">
                  <select
                    className={fieldClass}
                    value={dossierId}
                    onChange={(e) => {
                      setDossierId(e.target.value);
                      setPreviewHtml(null);
                      setPreviewKind("facture");
                    }}
                  >
                    {quotes.map((row) => (
                      <option key={row.dossierId} value={row.dossierId}>
                        {(row.hasDevis ? row.quoteNumber || "Devis" : "Sans devis") +
                          " — " +
                          row.courseTitle}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Client">
                  <div className="grid grid-cols-2 gap-2">
                    {(["professionnel", "particulier"] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => {
                          setBuyerKind(kind);
                          setMode(kind === "particulier" ? "deposit" : "full");
                          setPreviewHtml(null);
                        }}
                        className={`rounded-2xl border px-3 py-2 text-sm font-semibold ${
                          buyerKind === kind
                            ? "border-[#6E5BFF] bg-[#6E5BFF] text-white"
                            : "border-[#26304F] bg-[#0B1122] text-[#C9D2E8]"
                        }`}
                      >
                        {kind === "particulier" ? "Particulier" : "Professionnel"}
                      </button>
                    ))}
                  </div>
                </Field>
                {selected && selected.billedHtCents > 0 ? null : (
                  <>
                <Field label="Modalités">
                  <div className="grid grid-cols-2 gap-2">
                    {(["full", "deposit"] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setMode(item);
                          setPreviewHtml(null);
                        }}
                        className={`rounded-2xl border px-3 py-2 text-sm font-semibold ${
                          mode === item
                            ? "border-[#6E5BFF] bg-[#6E5BFF] text-white"
                            : "border-[#26304F] bg-[#0B1122] text-[#C9D2E8]"
                        }`}
                      >
                        {item === "deposit" ? "Acompte" : "100 %"}
                      </button>
                    ))}
                  </div>
                </Field>
                {mode === "deposit" ? (
                  <Field label="Montant de l’acompte TTC (€)">
                    <input
                      className={fieldClass}
                      inputMode="decimal"
                      placeholder={
                        selected
                          ? String(
                              Math.round(
                                ((selected.amountTtcCents || selected.amountHtCents) * 0.3) / 100,
                              ),
                            )
                          : "30 % du devis"
                      }
                      value={depositEuros}
                      onChange={(e) => {
                        setDepositEuros(e.target.value);
                        setPreviewHtml(null);
                      }}
                    />
                  </Field>
                ) : null}
                  </>
                )}
                {selected && gate?.installment ? (
                  <div className="rounded-2xl border border-[#26304F] bg-[#0B1122] p-3 text-sm">
                    <p className="font-semibold text-[#F4F7FF]">{selected.courseTitle}</p>
                    <p className="mt-2 text-[#F4F7FF]">
                      {installmentLabel(gate.installment.kind, gate.installment.shareBps)} ·{" "}
                      {formatEuro(gate.installment.ttcCents)} TTC
                    </p>
                    <p className="text-[#8A93AE]">
                      Devis {formatEuro(selected.amountTtcCents || selected.amountHtCents)} TTC
                      {gate.installment.remainingTtcCents > 0
                        ? ` · reste ${formatEuro(gate.installment.remainingTtcCents)} TTC`
                        : ""}
                    </p>
                  </div>
                ) : null}
                {selected && !selected.hasDevis ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void createQuote()}
                    className="w-full rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? "Création…" : "Créer le devis"}
                  </button>
                ) : null}
                {selected && targetOrgId ? (
                  <div className="grid grid-cols-2 gap-2">
                    {selected.hasDevis ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void loadQuotePreview(targetOrgId, selected.dossierId).catch((e) => {
                          setError(e instanceof Error ? e.message : "Aperçu du devis impossible");
                        })}
                        className="rounded-full border border-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Voir le devis
                      </button>
                    ) : <span />}
                    <a
                      className="rounded-full border border-[#26304F] px-4 py-2 text-center text-sm font-semibold text-[#C9D2E8]"
                      href={`/api/super/comptes-clients/${targetOrgId}/quotes/pdf?dossierId=${encodeURIComponent(selected.dossierId)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      PDF devis
                    </a>
                  </div>
                ) : null}
                {gate?.blockedReason && selected?.hasDevis ? (
                  <p className="text-xs text-[#FF8A80]">{gate.blockedReason}</p>
                ) : null}
                {error ? <p className="text-sm text-[#FF8A80]">{error}</p> : null}
                <button
                  type="button"
                  disabled={busy || !gate?.canIssue}
                  onClick={() => void loadPreview()}
                  className="w-full rounded-full border border-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Voir la facture
                </button>
                <button
                  type="button"
                  disabled={busy || !gate?.canIssue || !previewHtml}
                  onClick={() => void createInvoice()}
                  className="w-full rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Créer la facture
                </button>
              </>
            )}
          </div>
          <div className="min-h-0 overflow-auto bg-[#0B1122] p-4">
            {previewHtml ? (
              <iframe
                title={previewKind === "devis" ? "Aperçu devis" : "Aperçu facture"}
                className="h-[min(1400px,calc(100vh-80px))] w-full rounded-2xl bg-white"
                style={{ colorScheme: "light", backgroundColor: "#fff" }}
                srcDoc={previewHtml}
              />
            ) : (
              <p className="p-8 text-sm text-[#8A93AE]">
                Créez le devis pour le voir ici, ou choisissez les modalités puis « Voir la facture ».
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
