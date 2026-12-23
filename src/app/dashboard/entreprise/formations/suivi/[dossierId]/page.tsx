import Link from "next/link";
import { notFound } from "next/navigation";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { OrgSurMesureProposalFiche } from "@/components/org/org-surmesure-proposal-fiche";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { getOrgSurMesureCourseForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

export default async function EntrepriseFormationSuiviFichePage({
  params,
}: {
  params: Promise<{ dossierId: string }>;
}) {
  const { dossierId } = await params;
  const { orgId } = await requireEntrepriseOrgId(
    `/dashboard/entreprise/formations/suivi/${dossierId}`,
  );
  const service = getServiceRoleClient();
  if (!service) notFound();

  const [{ data: dossier }, orgRes] = await Promise.all([
    service
      .from("formation_dossiers")
      .select("id, course_title, training_course_id, organization_id")
      .eq("id", dossierId)
      .eq("organization_id", orgId)
      .maybeSingle(),
    service.from("organizations").select("name").eq("id", orgId).maybeSingle(),
  ]);

  if (!dossier) notFound();

  const courseId = String(dossier.training_course_id ?? "").trim();
  const courseResult = courseId
    ? await getOrgSurMesureCourseForOrg(orgId, courseId)
    : { course: null, error: undefined };

  if (courseResult.error && !courseResult.course) {
    return (
      <div className="flex min-h-screen bg-transparent text-[#0E1230]">
        <EnterpriseSidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <p className="text-sm text-[#B42318]">{courseResult.error}</p>
        </main>
      </div>
    );
  }

  if (!courseResult.course) {
    return (
      <div className="flex min-h-screen bg-transparent text-white">
        <EnterpriseSidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <Link
            href="/dashboard/entreprise/formations/suivi"
            className="text-sm font-semibold text-white/60 hover:text-white"
          >
            ‹ Suivi des formations
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold">
            {String(dossier.course_title ?? "").trim() || "Formation"}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/55">
            La fiche de présentation n’est pas encore disponible. Byound la prépare à partir de votre
            demande.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-transparent text-[#0E1230]">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <OrgSurMesureProposalFiche
          course={courseResult.course}
          organizationName={orgRes.data?.name || "Votre organisation"}
          backHref="/dashboard/entreprise/formations/suivi"
          backLabel="Suivi des formations"
        />
      </main>
    </div>
  );
}
