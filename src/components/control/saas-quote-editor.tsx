"use client";

import { useEffect, useMemo, useState } from "react";
import { amountsFromHt } from "@/lib/billing/amounts";
import { formatEuro } from "@/lib/money/format-euro";
import {
  parseSaasPriceOverrides,
  snapshotFromInput,
  type SaasPriceOverrides,
  type SaasQuoteSnapshot,
} from "@/lib/edge-site/pricing/quote-request";
import type { Commitment, QuoteInput, RecruitmentPlan } from "@/lib/edge-site/pricing/types";

type ClientForm = {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  siren: string;
  siret: string;
};

function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function inputToCents(raw: string): number | null {
  const cleaned = raw.replace(/[€\u00a0\u202f]/g, "").replace(/\s/g, "").replace(",", ".").trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

function catalogCents(catalog: SaasQuoteSnapshot, module: "rh" | "learning" | "recruitment"): number | null {
  return catalog.quote.lines.find((line) => line.module === module)?.monthlyCents ?? null;
}

export function SaasQuoteEditor({
  dealId,
  onClose,
  onSent,
}: {
  dealId: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [quoteNumber, setQuoteNumber] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [client, setClient] = useState<ClientForm>({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    address: "",
    siren: "",
    siret: "",
  });
  const [input, setInput] = useState<QuoteInput>({
    employees: 1,
    rh: true,
    learning: { enabled: false, learners: 1 },
    recruitment: { enabled: false, plan: "pro" },
    commitment: "annual",
  });
  const [prices, setPrices] = useState({ rh: "", learning: "", recruitment: "" });
  const [surDevis, setSurDevis] = useState({ rh: false, learning: false, recruitment: false });

  const catalog = useMemo(() => snapshotFromInput(input), [input]);
  const overrides = useMemo((): SaasPriceOverrides | undefined => {
    const next: SaasPriceOverrides = {};
    (["rh", "learning", "recruitment"] as const).forEach((key) => {
      const enabled = key === "rh" ? input.rh : key === "learning" ? input.learning.enabled : input.recruitment.enabled;
      if (!enabled) return;
      if (surDevis[key]) {
        next[key] = null;
        return;
      }
      const typed = inputToCents(prices[key]);
      const grid = catalogCents(catalog, key);
      if (typed != null && typed !== grid) next[key] = typed;
    });
    return parseSaasPriceOverrides(next);
  }, [catalog, input, prices, surDevis]);
  const snapshot = useMemo(() => snapshotFromInput(input, { overrides }), [input, overrides]);
  const vat = amountsFromHt(snapshot.quote.monthlyCents, "standard_20");

  function draftBody() {
    return {
      input,
      overrides: overrides ?? {},
      client: {
        companyName: client.companyName,
        contactName: client.contactName,
        email: client.email,
        phone: client.phone,
        address: client.address,
        siren: client.siren,
        siret: client.siret,
      },
    };
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/super/saas-quote-requests/${dealId}`);
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        quoteNumber?: string | null;
        snapshot?: SaasQuoteSnapshot;
        client?: ClientForm;
      };
      if (cancelled) return;
      if (!res.ok || !json.snapshot) {
        setError(json.error || "Devis introuvable.");
        setLoading(false);
        return;
      }
      const snap = json.snapshot;
      setQuoteNumber(json.quoteNumber ?? null);
      setInput(snap.input);
      setClient({
        companyName: json.client?.companyName ?? "",
        contactName: json.client?.contactName ?? "",
        email: json.client?.email ?? "",
        phone: json.client?.phone ?? "",
        address: json.client?.address ?? "",
        siren: json.client?.siren ?? "",
        siret: json.client?.siret ?? "",
      });
      const ov = snap.overrides ?? {};
      setSurDevis({
        rh: snap.input.rh && (ov.rh === null || snap.quote.lines.find((line) => line.module === "rh")?.monthlyCents == null),
        learning:
          snap.input.learning.enabled &&
          (ov.learning === null || snap.quote.lines.find((line) => line.module === "learning")?.monthlyCents == null),
        recruitment:
          snap.input.recruitment.enabled &&
          (ov.recruitment === null || snap.quote.lines.find((line) => line.module === "recruitment")?.monthlyCents == null),
      });
      setPrices({
        rh: centsToInput(snap.quote.lines.find((line) => line.module === "rh")?.monthlyCents),
        learning: centsToInput(snap.quote.lines.find((line) => line.module === "learning")?.monthlyCents),
        recruitment: centsToInput(snap.quote.lines.find((line) => line.module === "recruitment")?.monthlyCents),
      });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [dealId]);

  useEffect(() => {
    if (loading) return;
    const handle = window.setTimeout(() => {
      void (async () => {
        const res = await fetch(`/api/super/saas-quote-requests/${dealId}/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftBody()),
        });
        const json = (await res.json().catch(() => ({}))) as { html?: string; quoteNumber?: string; error?: string };
        if (!res.ok) {
          setError(json.error || "Aperçu impossible.");
          return;
        }
        setError(null);
        if (json.html) setHtml(json.html);
        if (json.quoteNumber) setQuoteNumber(json.quoteNumber);
      })();
    }, 450);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId, loading, input, prices, surDevis, client]);

  function fillFromGrid() {
    setSurDevis({ rh: false, learning: false, recruitment: false });
    setPrices({
      rh: centsToInput(catalogCents(catalog, "rh")),
      learning: centsToInput(catalogCents(catalog, "learning")),
      recruitment: centsToInput(catalogCents(catalog, "recruitment")),
    });
  }

  async function saveDraft() {
    setBusy("save");
    setError(null);
    const res = await fetch(`/api/super/saas-quote-requests/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draftBody()),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; quoteNumber?: string };
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Enregistrement impossible.");
      return;
    }
    if (json.quoteNumber) setQuoteNumber(json.quoteNumber);
  }

  async function sendQuote() {
    setBusy("send");
    setError(null);
    const res = await fetch(`/api/super/saas-quote-requests/${dealId}/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draftBody()),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Envoi impossible.");
      return;
    }
    onSent();
  }

  function modulePrice(
    key: "rh" | "learning" | "recruitment",
    enabled: boolean,
    onEnabled: (value: boolean) => void,
    label: string,
  ) {
    const grid = catalogCents(catalog, key);
    return (
      <div className="rounded-2xl border border-[#26304F] p-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} />
          {label}
        </label>
        {enabled ? (
          <div className="mt-2 space-y-2">
            <p className="text-[12px] text-[#9AA3BD]">Grille : {grid == null ? "sur devis" : `${formatEuro(grid)} HT / mois`}</p>
            <label className="flex items-center gap-2 text-sm text-[#C9D2E8]">
              <input
                type="checkbox"
                checked={surDevis[key]}
                onChange={(e) => setSurDevis((prev) => ({ ...prev, [key]: e.target.checked }))}
              />
              Sur devis
            </label>
            {surDevis[key] ? null : (
              <input
                value={prices[key]}
                onChange={(e) => setPrices((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
                inputMode="decimal"
                aria-label={`${label} HT / mois`}
              />
            )}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saas-quote-editor-title"
        className="flex h-[min(94vh,980px)] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[#1A2340] bg-[#111831] text-[#F4F7FF] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1A2340] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A93AE]">Devis SaaS</p>
            <h2 id="saas-quote-editor-title" className="text-lg font-extrabold">
              {quoteNumber || "Brouillon"} · {client.companyName || "Entreprise"}
            </h2>
            <p className="mt-1 text-sm text-[#C9D2E8]">
              {formatEuro(vat.htCents)} HT / mois · TVA 20 % · {formatEuro(vat.ttcCents)} TTC
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-[#8A93AE]">
            Fermer
          </button>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <div className="min-h-0 space-y-4 overflow-auto border-b border-[#1A2340] p-4 lg:border-b-0 lg:border-r">
            {loading ? <p className="text-sm text-[#8A93AE]">Chargement…</p> : null}
            <div className="space-y-2">
              <label className="block text-[12px] font-semibold text-[#8A93AE]">Entreprise</label>
              <input
                value={client.companyName}
                onChange={(e) => setClient((prev) => ({ ...prev, companyName: e.target.value }))}
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
              <input
                value={client.contactName}
                onChange={(e) => setClient((prev) => ({ ...prev, contactName: e.target.value }))}
                placeholder="Contact"
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
              <input
                value={client.email}
                onChange={(e) => setClient((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="E-mail"
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
              <input
                value={client.phone}
                onChange={(e) => setClient((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="Téléphone"
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
              <textarea
                value={client.address}
                onChange={(e) => setClient((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Adresse (si connue)"
                rows={3}
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
              <input
                value={client.siren}
                onChange={(e) => setClient((prev) => ({ ...prev, siren: e.target.value }))}
                placeholder="SIREN"
                className="w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-[12px] font-semibold text-[#8A93AE]">
                Collaborateurs
                <input
                  type="number"
                  min={1}
                  value={input.employees}
                  onChange={(e) => setInput((prev) => ({ ...prev, employees: Math.max(1, Number(e.target.value) || 1) }))}
                  className="mt-1 w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
                />
              </label>
              <label className="text-[12px] font-semibold text-[#8A93AE]">
                Formule
                <select
                  value={input.commitment}
                  onChange={(e) => setInput((prev) => ({ ...prev, commitment: e.target.value as Commitment }))}
                  className="mt-1 w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
                >
                  <option value="annual">Annuel, paiement mensuel</option>
                  <option value="prepaid">Paiement annuel (−20 %)</option>
                  <option value="flexible">Sans engagement (+20 %)</option>
                </select>
              </label>
            </div>

            {modulePrice("rh", input.rh, (rh) => setInput((prev) => ({ ...prev, rh })), "Byound RH")}
            {modulePrice(
              "learning",
              input.learning.enabled,
              (enabled) => setInput((prev) => ({ ...prev, learning: { ...prev.learning, enabled } })),
              "Byound Learning",
            )}
            {input.learning.enabled ? (
              <label className="-mt-2 block text-[12px] font-semibold text-[#8A93AE]">
                Licences
                <input
                  type="number"
                  min={1}
                  value={input.learning.learners}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      learning: { ...prev.learning, learners: Math.max(1, Number(e.target.value) || 1) },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
                />
              </label>
            ) : null}
            {modulePrice(
              "recruitment",
              input.recruitment.enabled,
              (enabled) => setInput((prev) => ({ ...prev, recruitment: { ...prev.recruitment, enabled } })),
              "Byound Recruitment",
            )}
            {input.recruitment.enabled ? (
              <select
                value={input.recruitment.plan}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    recruitment: { ...prev.recruitment, plan: e.target.value as RecruitmentPlan },
                  }))
                }
                className="-mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm"
              >
                <option value="essential">Essential</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
            ) : null}
            <button type="button" onClick={fillFromGrid} className="text-sm text-[#C4BAFF]">
              Revenir à la grille
            </button>
          </div>

          <div className="min-h-0 overflow-auto bg-[#0B1122] p-3">
            {html ? (
              <iframe
                title="Aperçu devis SaaS"
                className="h-[min(1400px,calc(94vh-160px))] w-full rounded-2xl bg-white"
                style={{ colorScheme: "light", backgroundColor: "#fff" }}
                srcDoc={html}
              />
            ) : (
              <p className="p-8 text-sm text-[#8A93AE]">{loading ? "Chargement du devis…" : error || "Aperçu indisponible."}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1A2340] px-5 py-3">
          {error ? <p className="mr-auto text-sm text-[#FF8A80]">{error}</p> : null}
          <button
            type="button"
            disabled={Boolean(busy) || loading}
            onClick={() => void saveDraft()}
            className="rounded-full border border-[#26304F] px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {busy === "save" ? "Enregistrement…" : "Enregistrer"}
          </button>
          <button
            type="button"
            disabled={Boolean(busy) || loading}
            onClick={() => void sendQuote()}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0B1220] disabled:opacity-50"
          >
            {busy === "send" ? "Envoi…" : "Envoyer le devis"}
          </button>
        </div>
      </div>
    </div>
  );
}
