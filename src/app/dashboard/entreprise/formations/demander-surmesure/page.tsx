import Link from "next/link";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { EntrepriseSurmesureRequestForm } from "@/components/entreprise/surmesure-request-form";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { loadSurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EntrepriseDemanderSurmesurePage({
  searchParams,
}: {
  searchParams?: Promise<{ title?: string }>;
}) {
  const { orgId } = await requireEntrepriseOrgId("/dashboard/entreprise/formations/demander-surmesure");
  const sp = (await searchParams) ?? {};
  const service = getServiceRoleClient();
  const company = service ? await loadSurMesureOrgContext(service, orgId) : null;

  return (
    <div className="flex min-h-screen bg-[#f6f3fb] text-gray-900">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <header className="mx-auto mb-8 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-500">Avec Byound</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-gray-950">
            Créer ma formation et en faire la demande à Byound
          </h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            Même cadrage qu’une formation sur-mesure : objectifs, public, compétences, et le contenu pédagogique
            (sections, chapitres, sous-chapitres). Vous envoyez le dossier à Byound. Ce n’est pas une formation que
            vous publiez vous-même.
          </p>
          <p className="mt-3 text-sm">
            <Link href="/dashboard/entreprise/formations/demander" className="font-semibold text-violet-700">
              Demander une formation du catalogue →
            </Link>
          </p>
        </header>
        <div className="mx-auto max-w-3xl">
          <EntrepriseSurmesureRequestForm company={company} initialTitle={typeof sp.title === "string" ? sp.title : ""} />
        </div>
      </main>
    </div>
  );
}
