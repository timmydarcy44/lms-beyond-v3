"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PdcCockpit } from "@/lib/entreprise/pdc-cockpit";
import { eurosToCents } from "@/lib/entreprise/pdc";

function formatEuro(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
    cents / 100,
  );
}

export function EntreprisePdcHomeCard() {
  const year = new Date().getFullYear();
  const [snapshot, setSnapshot] = useState<PdcCockpit | null>(null);
  const [budget, setBudget] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/dashboard/entreprise/pilotage?year=${year}`);
        const json = (await res.json()) as PdcCockpit & { error?: string };
        if (cancelled) return;
        if (res.status === 401 || res.status === 403) {
          setHidden(true);
          return;
        }
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        setSnapshot(json);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Chargement impossible");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year]);

  if (hidden || !snapshot) {
    if (error) {
      return (
        <section className="mt-6 rounded-[24px] border border-[#E7E6E1] bg-white p-5">
          <p className="text-sm font-semibold text-[#0B0F1E]">Plan de développement des compétences</p>
          <p className="mt-1 text-sm text-[#B42318]">{error}</p>
        </section>
      );
    }
    return null;
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      if (eurosToCents(budget) == null) throw new Error("Indiquez un montant en euros.");
      const res = await fetch("/api/dashboard/entreprise/pilotage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, amount_euros: budget }),
      });
      const json = (await res.json()) as PdcCockpit & { error?: string };
      if (!res.ok) throw new Error(json.error || "Enregistrement impossible");
      setSnapshot(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-[28px] bg-[#070C1C] p-5 text-white">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">PDC {year}</p>
      {snapshot.hasEnvelope ? (
        <>
          <p className="mt-2 text-2xl font-extrabold">{formatEuro(snapshot.availableCents)} disponibles</p>
          <p className="mt-1 text-sm text-white/60">
            Enveloppe {formatEuro(snapshot.budgetCents)} · consommée {formatEuro(snapshot.consumedPdcCents)}
          </p>
          <Link
            href="/dashboard/entreprise/pilotage"
            className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-bold text-[#070C1C]"
          >
            Ouvrir le pilotage
          </Link>
        </>
      ) : (
        <>
          <h2 className="mt-2 text-lg font-extrabold">Renseignez votre enveloppe PDC {year}</h2>
          <p className="mt-1 text-sm text-white/65">C’est l’entreprise qui saisit son budget, pas Byound.</p>
          {snapshot.readOnly ? (
            <p className="mt-3 text-sm text-white/70">Lecture seule sur cet accès.</p>
          ) : (
            <div className="mt-4 flex max-w-lg flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <input
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  inputMode="decimal"
                  aria-label="Montant de l’enveloppe PDC"
                  placeholder="Ex. 25000"
                  className="w-full rounded-2xl border border-white/15 bg-white/10 py-3 pl-4 pr-10 text-base font-bold outline-none"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/55">
                  €
                </span>
              </div>
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#070C1C] disabled:opacity-60"
              >
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          )}
          {error ? <p className="mt-2 text-sm text-rose-300">{error}</p> : null}
          <Link href="/dashboard/entreprise/pilotage" className="mt-3 inline-block text-sm font-semibold text-white/70 underline">
            Voir le détail du plan
          </Link>
        </>
      )}
    </section>
  );
}
