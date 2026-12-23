import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AvecByoundTabs } from "@/components/entreprise/avec-byound-tabs";
import {
  CreerEtDemanderLanding,
  type LandingDraft,
  type LandingModuleChip,
} from "@/components/entreprise/creer-et-demander-landing";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EntrepriseDemanderSurmesurePage({
  searchParams,
}: {
  searchParams?: Promise<{ title?: string }>;
}) {
  const { orgId } = await requireEntrepriseOrgId("/dashboard/entreprise/formations/demander-surmesure");
  const sp = (await searchParams) ?? {};
  const title = typeof sp.title === "string" ? sp.title.trim() : "";
  const zeroHref = title
    ? `/dashboard/entreprise/formations/demander-surmesure/zero?title=${encodeURIComponent(title)}`
    : "/dashboard/entreprise/formations/demander-surmesure/zero";

  const service = getServiceRoleClient();
  let modules: LandingModuleChip[] = [];
  let drafts: LandingDraft[] = [];
  if (service) {
    const [moduleRes, draftRes] = await Promise.all([
      service
        .from("training_courses")
        .select("id, title, domain")
        .eq("source", "module")
        .is("organization_id", null)
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .limit(3),
      service
        .from("training_courses")
        .select("id, title, updated_at")
        .eq("organization_id", orgId)
        .eq("source", "surmesure")
        .eq("proposal_status", "draft")
        .order("updated_at", { ascending: false })
        .limit(3),
    ]);
    if (!moduleRes.error) {
      modules = (moduleRes.data ?? []).map((row) => ({
        id: String(row.id),
        title: String(row.title ?? "").trim() || "Module",
        domain: String(row.domain ?? "").trim(),
      }));
    }
    if (!draftRes.error) {
      drafts = (draftRes.data ?? []).map((row) => ({
        id: String(row.id),
        title: String(row.title ?? "").trim() || "Demande",
        updatedAt: String(row.updated_at ?? ""),
      }));
    }
  }

  return (
    <div className="flex min-h-screen bg-transparent text-[#0B1220]">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1">
        <div className="mx-auto max-w-[1180px] px-4 py-12 sm:px-8 lg:px-16">
          <header className="mb-6">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[2px] text-[#6E4BFF]">Avec Byound</p>
            <h1 className="mt-3 text-[32px] font-extrabold leading-[1.05] tracking-[-1.8px] text-[#0B1220] sm:text-[44px]">
              Créez votre formation.
              <span className="mt-1 block text-[#9AA0B8]">Byound s’occupe du reste.</span>
            </h1>
          </header>
          <AvecByoundTabs variant="light" />
          <CreerEtDemanderLanding
            zeroHref={zeroHref}
            modulesHref="/dashboard/entreprise/formations/demander-surmesure/modules"
            modules={modules}
            drafts={drafts}
          />
        </div>
      </main>
    </div>
  );
}
