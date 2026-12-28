"use client";

import { formatEuro } from "@/lib/business-plan/compute";
import { SELLABLE_CATALOG, familyLabel, unitLabel } from "@/lib/business-plan/catalog";
import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

const FAMILIES = ["formation", "licences", "studio", "care"] as const;

export function RevenusCa() {
  const { board, error } = useBusinessPlan();
  if (!board?.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement…"}</p>;
  }

  return (
    <RevenusShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={board.canEdit}>
      <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
        <h2 className="text-lg font-extrabold text-[#EEF0F8]">Catalogue de vente</h2>
        <p className="mt-1 text-sm text-[#8F98B8]">
          Prix unitaires HT. RH, LMS et recrutement repris des tarifs publics Byound. Formation, Studio et Care : moyennes métier.
          Une convention signée compte ici comme CA engagé : la facture suit, l’encaissement OPCO jusqu’à 90 jours (sauf PDC entreprise).
        </p>
        <div className="mt-6 space-y-6">
          {FAMILIES.map((family) => {
            const items = SELLABLE_CATALOG.filter((item) => item.family === family);
            return (
              <div key={family}>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8F98B8]">{familyLabel(family)}</p>
                <ul className="mt-2 grid gap-2 min-[900px]:grid-cols-2">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between rounded-2xl bg-[#0D1328] px-4 py-3">
                      <div>
                        <p className="text-sm font-extrabold text-[#EEF0F8]">{item.label}</p>
                        <p className="text-xs text-[#8F98B8]">{item.source}</p>
                      </div>
                      <p className="text-right text-lg font-extrabold text-[#EEF0F8]">
                        {formatEuro(item.price)}
                        <span className="mt-0.5 block text-[11px] font-semibold text-[#8F98B8]">{unitLabel(item.unit)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </RevenusShell>
  );
}
