import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { EntreprisePilotageClient } from "@/components/entreprise/entreprise-pilotage-client";
import { readImpersonationContext } from "@/lib/control/session";
import { loadPdcSnapshot } from "@/lib/entreprise/load-pdc-snapshot";
import { pdcYearFrom } from "@/lib/entreprise/pdc-handlers";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";

export const dynamic = "force-dynamic";

export default async function EntreprisePilotagePage({
  searchParams,
}: {
  searchParams?: Promise<{ annee?: string }>;
}) {
  const { orgId } = await requireEntrepriseOrgId("/dashboard/entreprise/pilotage");
  const sp = (await searchParams) ?? {};
  const year = pdcYearFrom(sp.annee);
  const impersonation = await readImpersonationContext();
  const readOnly = Boolean(impersonation && !impersonation.expired && impersonation.mode === "read");
  const { snapshot, error } = await loadPdcSnapshot(orgId, year, { readOnly });

  return (
    <div className="flex min-h-screen bg-[#0b0a12] text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          {error ? <p className="mb-4 text-sm text-rose-300">{error}</p> : null}
          <EntreprisePilotageClient initial={snapshot} variant="page" />
        </div>
      </main>
    </div>
  );
}
