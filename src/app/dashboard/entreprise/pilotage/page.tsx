import { redirect } from "next/navigation";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { EntreprisePilotageClient } from "@/components/entreprise/entreprise-pilotage-client";
import { loadPdcSnapshot } from "@/lib/entreprise/load-pdc-snapshot";
import { pdcYearFrom, resolveEntreprisePdcAccess } from "@/lib/entreprise/pdc-handlers";

export const dynamic = "force-dynamic";

export default async function EntreprisePilotagePage({
  searchParams,
}: {
  searchParams?: Promise<{ annee?: string }>;
}) {
  const access = await resolveEntreprisePdcAccess();
  if (!access.ok) {
    if (access.status === 401) redirect("/login?next=/dashboard/entreprise/pilotage");
    redirect("/dashboard/entreprise");
  }
  const sp = (await searchParams) ?? {};
  const year = pdcYearFrom(sp.annee);
  const { snapshot, error } = await loadPdcSnapshot(access.orgId, year, { readOnly: access.readOnly });

  return (
    <div className="flex min-h-screen bg-transparent text-white">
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
