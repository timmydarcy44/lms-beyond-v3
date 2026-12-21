import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AvecByoundTabs } from "@/components/entreprise/avec-byound-tabs";
import { EntreprisePilotageClient } from "@/components/entreprise/entreprise-pilotage-client";
import { loadPdcSnapshot } from "@/lib/entreprise/load-pdc-snapshot";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";

export const dynamic = "force-dynamic";

export default async function EntreprisePilotagePage() {
  const { orgId } = await requireEntrepriseOrgId("/dashboard/entreprise/pilotage");
  const year = new Date().getFullYear();
  const { snapshot, error } = await loadPdcSnapshot(orgId, year);

  return (
    <div className="flex min-h-screen bg-[#0b0a12] text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <header className="mx-auto mb-2 max-w-6xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Avec Byound</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Pilotage</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/60">
            Saisissez votre plan de développement des compétences. Chaque formation Byound facturée en
            financement PDC diminue l’enveloppe. Les financements OPCO sont affichés à part.
          </p>
        </header>
        <div className="mx-auto max-w-6xl">
          <AvecByoundTabs />
          {error ? <p className="mb-4 text-sm text-rose-300">{error}</p> : null}
          <EntreprisePilotageClient initial={snapshot} />
        </div>
      </main>
    </div>
  );
}
