import Link from "next/link";
import { notFound } from "next/navigation";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { OrgFormationsShell } from "@/components/org/org-formations-shell";
import { OrgSurMesureProposalFiche } from "@/components/org/org-surmesure-proposal-fiche";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { getProposedSurMesureForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

export default async function EntrepriseFormationPropositionDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const { orgId } = await requireEntrepriseOrgId(
    `/dashboard/entreprise/formations/propositions/${courseId}`,
  );
  const service = getServiceRoleClient();
  const [{ course, error }, orgRes] = await Promise.all([
    getProposedSurMesureForOrg(orgId, courseId),
    service
      ? service.from("organizations").select("name").eq("id", orgId).maybeSingle()
      : Promise.resolve({ data: null as { name: string } | null }),
  ]);

  if (error && !course) {
    return (
      <div className="flex min-h-screen bg-[#0b0a12] text-white">
        <EnterpriseSidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:pl-[280px]">
          <p className="text-sm text-[#FF8A9B]">{error}</p>
        </main>
      </div>
    );
  }
  if (!course) notFound();

  return (
    <div className="flex min-h-screen bg-[#0b0a12] text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:pl-[280px]">
        <OrgFormationsShell
          basePath="/dashboard/entreprise/formations"
          title={course.title}
          lead="Fiche de proposition de formation sur-mesure."
          variant="dark"
          hideTabs
        >
          <p className="no-print mb-4">
            <Link
              href="/dashboard/entreprise/formations/propositions"
              className="text-sm text-white/55 hover:text-white"
            >
              ← Toutes les propositions
            </Link>
          </p>
          <OrgSurMesureProposalFiche
            course={course}
            organizationName={orgRes.data?.name || "Votre organisation"}
          />
        </OrgFormationsShell>
      </main>
    </div>
  );
}
