"use client";

import { formatEuro } from "@/lib/business-plan/compute";
import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

export function RevenusCharges() {
  const { board, error, save } = useBusinessPlan();
  if (!board?.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement…"}</p>;
  }
  const { charges, canEdit } = board;
  const monthly = charges.filter((item) => item.periodicity === "mensuelle").reduce((sum, item) => sum + item.amount, 0);

  return (
    <RevenusShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#EEF0F8]">Charges</h2>
            <p className="mt-1 text-sm text-[#8F98B8]">{formatEuro(monthly)} / mois (hors ponctuelles)</p>
          </div>
          {canEdit ? (
            <button
              type="button"
              className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#070C1C]"
              onClick={() => void save({ kind: "charge", label: "Nouvelle charge", amount: 0, periodicity: "mensuelle", status: "estimation" })}
            >
              + Ajouter
            </button>
          ) : null}
        </div>
        <ul className="mt-5 space-y-3">
          {charges.map((charge) => (
            <li key={charge.id ?? charge.label} className="flex flex-wrap items-center gap-2 border-b border-[#1E2747] pb-3">
              <input
                disabled={!canEdit}
                className="min-w-[180px] flex-1 rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8]"
                defaultValue={charge.label}
                onBlur={(event) => {
                  if (event.target.value === charge.label) return;
                  void save({ kind: "charge", id: charge.id, label: event.target.value });
                }}
              />
              <input
                disabled={!canEdit}
                className="w-28 rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8]"
                defaultValue={charge.amount}
                onBlur={(event) => {
                  const next = Number(event.target.value);
                  if (!Number.isFinite(next) || next === charge.amount) return;
                  void save({ kind: "charge", id: charge.id, amount: next });
                }}
              />
              <span className="text-sm text-[#8F98B8]">
                {formatEuro(charge.amount)} · {charge.periodicity}
              </span>
              {charge.status === "estimation" ? (
                <span className="rounded-full bg-[#F2CF6B22] px-2 py-0.5 text-[11px] text-[#F2CF6B]">Estimation</span>
              ) : null}
              {canEdit ? (
                <button type="button" className="text-[12px] text-[#FF6B7D]" onClick={() => void save({ kind: "charge-delete", id: charge.id })}>
                  Supprimer
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </RevenusShell>
  );
}
