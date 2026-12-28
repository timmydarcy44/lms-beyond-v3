"use client";

import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

export function BpHypotheses() {
  const { board, error, save } = useBusinessPlan();
  if (!board?.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement…"}</p>;
  }
  const { hypotheses, canEdit } = board;

  return (
    <RevenusShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      <section className="rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
        <h2 className="text-lg font-extrabold text-[#EEF0F8]">Hypothèses</h2>
        <ul className="mt-4 space-y-3">
          {hypotheses.map((row) => (
            <li key={row.id ?? row.key} className="grid gap-2 border-b border-[#1E2747] pb-3 sm:grid-cols-[1fr_140px_1fr]">
              <p className="text-sm font-semibold text-[#EEF0F8]">{row.label}</p>
              <input
                disabled={!canEdit}
                className="rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8]"
                defaultValue={row.value}
                onBlur={(event) => {
                  const next = Number(event.target.value);
                  if (!Number.isFinite(next) || next === row.value) return;
                  void save({ kind: "hypothesis", id: row.id, value: next });
                }}
              />
              <p className="text-sm text-[#8F98B8]">{row.comment || row.unit}</p>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-[#8F98B8]">Les charges se gèrent dans l’onglet Charges. Le catalogue de vente est dans l’onglet CA.</p>
    </RevenusShell>
  );
}
