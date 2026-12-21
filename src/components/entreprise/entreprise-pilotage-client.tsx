"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { useEntrepriseOverview } from "@/hooks/use-entreprise-overview";
import { filterRealEntrepriseEmployees } from "@/lib/entreprise/demo-employee-id";
import { formatEuro } from "@/lib/money/format-euro";
import type { PdcLine, PdcSnapshot } from "@/lib/entreprise/pdc";

function employeeLabel(row: { first_name: string | null; last_name: string | null; email: string | null }) {
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return name || row.email || "Collaborateur";
}

export function EntreprisePilotageClient({ initial }: { initial: PdcSnapshot }) {
  const { data } = useEntrepriseOverview();
  const employees = useMemo(
    () => filterRealEntrepriseEmployees(data?.employees ?? []),
    [data?.employees],
  );
  const [snapshot, setSnapshot] = useState(initial);
  const [budget, setBudget] = useState(String((initial.budgetCents / 100).toFixed(0)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [funding, setFunding] = useState<"pdc" | "opco">("pdc");
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    setSnapshot(initial);
    setBudget(String((initial.budgetCents / 100).toFixed(0)));
  }, [initial]);

  async function saveBudget() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/entreprise/pilotage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: snapshot.year, amount_euros: budget }),
      });
      const json = (await res.json()) as PdcSnapshot & { error?: string };
      if (!res.ok) throw new Error(json.error || "Enregistrement impossible");
      setSnapshot(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  async function addExternal() {
    setSaving(true);
    setError(null);
    try {
      const participants = employees
        .filter((emp) => selected.includes(emp.id))
        .map((emp) => ({ id: emp.id, name: employeeLabel(emp) }));
      const res = await fetch("/api/dashboard/entreprise/pilotage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: snapshot.year,
          title,
          amount_euros: amount,
          funding,
          participants,
        }),
      });
      const json = (await res.json()) as PdcSnapshot & { error?: string };
      if (!res.ok) throw new Error(json.error || "Ajout impossible");
      setSnapshot(json);
      setOpen(false);
      setTitle("");
      setAmount("");
      setFunding("pdc");
      setSelected([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ajout impossible");
    } finally {
      setSaving(false);
    }
  }

  async function removeExternal(id: string) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/pilotage?id=${encodeURIComponent(id)}&year=${snapshot.year}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as PdcSnapshot & { error?: string };
      if (!res.ok) throw new Error(json.error || "Suppression impossible");
      setSnapshot(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Suppression impossible");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
            PDC {snapshot.year}
          </p>
          <div className="mt-3 flex items-end gap-2">
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              inputMode="decimal"
              className="w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-2xl font-extrabold text-white outline-none focus:border-violet-400"
              aria-label="Montant du plan de développement des compétences"
            />
            <span className="pb-2 text-sm text-white/50">€</span>
          </div>
          <button
            type="button"
            onClick={() => void saveBudget()}
            disabled={saving}
            className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-60"
          >
            Enregistrer l’enveloppe
          </button>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Restant PDC</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{formatEuro(snapshot.remainingCents)}</p>
          <p className="mt-2 text-sm text-white/50">
            Déjà imputé : {formatEuro(snapshot.pdcSpentCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">OPCO</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{formatEuro(snapshot.opcoCents)}</p>
          <p className="mt-2 text-sm text-white/50">
            Formations financées par les OPCO, hors enveloppe PDC.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">Actions de formation</h2>
            <p className="mt-1 text-sm text-white/50">
              Les factures Byound en financement PDC diminuent l’enveloppe. Les OPCO sont isolées.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
          >
            <Plus className="h-4 w-4" />
            Formation hors Byound
          </button>
        </div>
        <ul className="mt-5 divide-y divide-white/8">
          {snapshot.lines.length === 0 ? (
            <li className="py-8 text-center text-sm text-white/45">Aucune action enregistrée cette année.</li>
          ) : (
            snapshot.lines.map((line) => <LineRow key={line.id} line={line} onRemove={removeExternal} />)
          )}
        </ul>
      </section>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-3xl bg-[#12111a] p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-extrabold">Ajouter une formation hors Byound</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="text-white/60">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <label className="block text-sm font-semibold">
                Intitulé
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none focus:border-violet-400"
                />
              </label>
              <label className="block text-sm font-semibold">
                Montant (€)
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="decimal"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none focus:border-violet-400"
                />
              </label>
              <label className="block text-sm font-semibold">
                Financement
                <select
                  value={funding}
                  onChange={(e) => setFunding(e.target.value as "pdc" | "opco")}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none"
                >
                  <option value="pdc">PDC (déduit de l’enveloppe)</option>
                  <option value="opco">OPCO</option>
                </select>
              </label>
              <fieldset>
                <legend className="text-sm font-semibold">Collaborateurs participants</legend>
                <div className="mt-2 max-h-48 space-y-2 overflow-auto rounded-xl border border-white/10 p-3">
                  {employees.length === 0 ? (
                    <p className="text-sm text-white/45">Aucun collaborateur dans l’annuaire.</p>
                  ) : (
                    employees.map((emp) => (
                      <label key={emp.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selected.includes(emp.id)}
                          onChange={(e) =>
                            setSelected((prev) =>
                              e.target.checked ? [...prev, emp.id] : prev.filter((id) => id !== emp.id),
                            )
                          }
                        />
                        {employeeLabel(emp)}
                      </label>
                    ))
                  )}
                </div>
              </fieldset>
              <button
                type="button"
                onClick={() => void addExternal()}
                disabled={saving}
                className="w-full rounded-full bg-white py-3 text-sm font-extrabold text-black disabled:opacity-60"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LineRow({
  line,
  onRemove,
}: {
  line: PdcLine;
  onRemove: (id: string) => void;
}) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-4">
      <div>
        <p className="font-semibold">{line.title}</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
          {line.source === "byound" ? "Byound" : "Hors Byound"}
          {line.funding === "opco" ? " · OPCO" : " · PDC"}
        </p>
        {line.participants.length ? (
          <p className="mt-1 text-sm text-white/55">
            {line.participants.map((item) => item.name).join(", ")}
          </p>
        ) : null}
      </div>
      <div className="text-right">
        <p className="font-extrabold">{formatEuro(line.amountCents)}</p>
        {line.source === "external" ? (
          <button
            type="button"
            onClick={() => onRemove(line.id)}
            className="mt-1 text-xs font-semibold text-white/40 hover:text-white"
          >
            Retirer
          </button>
        ) : null}
      </div>
    </li>
  );
}
