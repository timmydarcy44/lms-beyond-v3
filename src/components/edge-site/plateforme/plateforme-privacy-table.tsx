import { PLATEFORME_PRIVACY_ROWS, type PrivacyMark } from "@/lib/plateforme/plateforme-hub";

function Mark({ value }: { value: PrivacyMark }) {
  if (value === "yes") {
    return <span className="font-semibold text-[#8FE0B0]">Oui</span>;
  }
  if (value === "no") {
    return <span className="text-white/40">Non</span>;
  }
  return <span className="font-medium text-[#E2C07A]">Partiel</span>;
}

export function PlateformePrivacyTable() {
  return (
    <div className="overflow-x-auto rounded-[24px] border border-white/10">
      <table className="min-w-[720px] w-full border-collapse text-left text-sm">
        <caption className="sr-only">Qui voit quoi sur la plateforme Byound</caption>
        <thead>
          <tr className="border-b border-white/10 bg-white/5 text-[12px] uppercase tracking-[0.12em] text-white/55">
            <th scope="col" className="px-4 py-3 font-medium">
              Donnée
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Apprenant
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Tuteur
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              RH / manager
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Byound
            </th>
          </tr>
        </thead>
        <tbody>
          {PLATEFORME_PRIVACY_ROWS.map((row) => (
            <tr key={row.label} className="border-b border-white/10 align-top">
              <th scope="row" className="px-4 py-4 font-semibold text-white">
                {row.label}
                {row.note ? <p className="mt-1 font-normal text-[12px] leading-relaxed text-white/45">{row.note}</p> : null}
              </th>
              <td className="px-4 py-4">
                <Mark value={row.apprenant} />
              </td>
              <td className="px-4 py-4">
                <Mark value={row.tuteur} />
              </td>
              <td className="px-4 py-4">
                <Mark value={row.rh} />
              </td>
              <td className="px-4 py-4">
                <Mark value={row.byound} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-4 py-3 text-[12px] text-white/40">[à valider avec votre DPO]</p>
    </div>
  );
}
