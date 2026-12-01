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
    <div className="flex min-h-screen bg-[#0b0a12] text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:pl-[280px]">
        <OrgFormationsShell
          basePath="/dashboard/entreprise/formations"
          title="Proposition de formation"
          lead="Fiches sur-mesure conçues par Byound pour votre organisation. Demandez une modification, téléchargez ou imprimez la proposition."
          variant="dark"
          hideTabs
        >
          {error ? <p className="mb-4 text-sm text-[#FF8A9B]">{error}</p> : null}
          {courses.length === 0 ? (
            <OrgFormationsEmpty
              variant="dark"
              title="Aucune proposition pour le moment"
              description="Lorsque Byound vous proposera une formation sur-mesure, elle apparaîtra ici."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/dashboard/entreprise/formations/propositions/${course.id}`}
                  className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/25 hover:bg-white/[0.06]"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/40">
                    {proposalStatusLabel(course.proposal_status)}
                    {course.proposed_at ? ` · ${formatProposalDate(course.proposed_at)}` : ""}
                  </p>
                  <h2 className="mt-2 text-lg font-extrabold text-white">{course.title}</h2>
                  {course.short_description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-white/55">
                      {course.short_description}
                    </p>
                  ) : null}
                  <p className="mt-4 text-xs font-semibold text-white/70">Ouvrir la fiche →</p>
                </Link>
              ))}
            </div>
          )}
        </OrgFormationsShell>
      </main>
    </div>
  );
}
