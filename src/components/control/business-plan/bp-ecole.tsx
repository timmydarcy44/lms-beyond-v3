"use client";

import { addMonthKey, formatEuro } from "@/lib/business-plan/compute";
import { hypothesesToMap } from "@/lib/business-plan/compute";
import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

const ADMISSION_MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09"];

export function BpEcole() {
  const { board, error, save } = useBusinessPlan();
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement…"}</p>;
  }
  const hypo = hypothesesToMap(board.hypotheses);
  const campaignYear = String(Number(board.exercice.starts_on.slice(0, 4)) + 1);
  const labels = ADMISSION_MONTHS.map((month) => `${campaignYear}-${month}`);
  let cumulObj = 0;
  let cumulReal = 0;

  const schedule: Array<{ month: string; amount: number; label: string }> = [];
  board.plan.slices.forEach((slice, index) => {
    const started = slice.volumes.schoolContractsStarted;
    if (!started) return;
    const amount = started * hypo.schoolOpcoAmount;
    schedule.push({ month: slice.month, amount: amount * (hypo.schoolInvoiceStartPct / 100), label: `Démarrage ${started} contrats` });
    schedule.push({ month: addMonthKey(slice.month, 6), amount: amount * (hypo.schoolInvoiceM7Pct / 100), label: `7e mois (${started})` });
    schedule.push({ month: addMonthKey(slice.month, 9), amount: amount * (hypo.schoolInvoiceM10Pct / 100), label: `10e mois (${started})` });
    void index;
  });

  return (
    <RevenusShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={board.canEdit}>
      <section className="rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
        <h2 className="text-lg font-extrabold text-[#EEF0F8]">Campagne d’admission {campaignYear}</h2>
        <p className="mt-1 text-sm text-[#8F98B8]">Première rentrée septembre 2028. Objectif {hypo.schoolAdmittedTarget} admis (campagne janvier → septembre 2028). Aucun contrat facturé sur cet exercice.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-[#8F98B8]">
                <th className="px-3 py-2 text-left">Mois</th>
                <th className="px-3 py-2">Objectif</th>
                <th className="px-3 py-2">Réalisé</th>
                <th className="px-3 py-2">Cumul obj.</th>
                <th className="px-3 py-2">Cumul réel</th>
              </tr>
            </thead>
            <tbody>
              {labels.map((month, index) => {
                const objectif = board.admissions[index] ?? 0;
                const real = board.realized?.admissionsByMonth[month] ?? 0;
                cumulObj += objectif;
                cumulReal += real;
                return (
                  <tr key={month} className="border-t border-[#1E2747] text-[#EEF0F8]">
                    <td className="px-3 py-2">{month}</td>
                    <td className="px-3 py-2 text-center">
                      {board.canEdit ? (
                        <input
                          className="w-16 rounded-lg border border-[#1E2747] bg-[#0D1328] px-1 py-1 text-center"
                          defaultValue={objectif}
                          onBlur={(event) => {
                            const next = Number(event.target.value);
                            if (!Number.isFinite(next) || next === objectif) return;
                            void save({ kind: "objective", month, activity: "school", indicator: "admissions", value: next });
                          }}
                        />
                      ) : (
                        objectif
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">{real}</td>
                    <td className="px-3 py-2 text-center">{cumulObj}</td>
                    <td className="px-3 py-2 text-center">{cumulReal}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
        <h2 className="text-lg font-extrabold text-[#EEF0F8]">Échéancier OPCO ({hypo.schoolInvoiceStartPct}/{hypo.schoolInvoiceM7Pct}/{hypo.schoolInvoiceM10Pct})</h2>
        <p className="mt-1 text-sm text-[#8F98B8]">Déduit des contrats démarrés saisis dans le plan. Les dates réelles de contrat ne sont pas encore en base candidature.</p>
        <ul className="mt-4 space-y-2 text-sm text-[#EEF0F8]">
          {schedule.map((item, index) => (
            <li key={`${item.month}-${index}`} className="flex justify-between gap-3 border-b border-[#1E2747] py-2">
              <span>
                {item.month} · {item.label}
              </span>
              <span className="font-semibold">{formatEuro(item.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </RevenusShell>
  );
}
