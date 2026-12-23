import Link from "next/link";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { OrgFormationsEmpty, OrgFormationsShell } from "@/components/org/org-formations-shell";
import { getSession } from "@/lib/auth/session";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import {
  formatProposalDate,
  proposalStatusLabel,
} from "@/lib/training-courses/surmesure-proposals";
import { listProposedSurMesureForOrg } from "@/lib/training-courses/surmesure-proposals-server";

export const dynamic = "force-dynamic";

export default async function EntrepriseFormationsPropositionsPage() {
  const session = await getSession();
  const jade = isJadeDemoEmail(session?.email);
  const { orgId } = jade
    ? { orgId: "jade-org" }
    : await requireEntrepriseOrgId("/dashboard/entreprise/formations/propositions");
  const { courses, error } = jade
    ? { courses: [], error: undefined }
    : await listProposedSurMesureForOrg(orgId);

  return (
    <div className="flex min-h-screen bg-transparent text-[#0E1230]">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <OrgFormationsShell
          basePath="/dashboard/entreprise/formations"
          title="Propositions de formation"
          lead="Les formations conçues par Byound pour votre organisation. Ouvrez-les pour les accepter, demander une modification ou télécharger le PDF."
          variant="light"
          hideTabs
        >
          <div className="mb-5 flex flex-wrap justify-end gap-2">
            <Link
              href="/dashboard/entreprise/formations/demander-surmesure"
              className="inline-flex h-11 items-center rounded-full bg-[#0E1230] px-4 text-sm font-bold text-white"
            >
              Créer et demander à Byound
            </Link>
            <Link
              href="/dashboard/entreprise/formations/demander"
              className="inline-flex h-11 items-center rounded-full border border-[#0E1230]/15 px-4 text-sm font-bold text-[#0E1230]"
            >
              Catalogue
            </Link>
          </div>
          {error ? <p className="mb-4 text-sm text-[#B42318]">{error}</p> : null}
          {courses.length === 0 ? (
            <OrgFormationsEmpty
              variant="light"
              title="Aucune proposition pour le moment"
              description="Lorsque Byound vous proposera une formation sur-mesure, elle apparaîtra ici."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/dashboard/entreprise/formations/propositions/${course.id}`}
                  className="rounded-[32px] bg-white p-5 transition hover:bg-[#F4F3FA]"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6E5BFF]">
                    {proposalStatusLabel(course.proposal_status)}
                    {course.proposed_at ? ` · ${formatProposalDate(course.proposed_at)}` : ""}
                  </p>
                  <h2 className="mt-2 text-lg font-extrabold text-[#0E1230]">{course.title}</h2>
                  {course.short_description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-[#5B6380]">
                      {course.short_description}
                    </p>
                  ) : null}
                  <p className="mt-4 text-xs font-semibold text-[#6E5BFF]">Ouvrir la fiche →</p>
                </Link>
              ))}
            </div>
          )}
        </OrgFormationsShell>
      </main>
    </div>
  );
}
