import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { OrgBillingHub } from "@/components/org/org-billing-hub";
import { OrgFormationsShell } from "@/components/org/org-formations-shell";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";

export const dynamic = "force-dynamic";

export default async function EntrepriseDocumentsPage() {
  await requireEntrepriseOrgId("/dashboard/entreprise/formations/documents");

  return (
    <div className="flex min-h-screen bg-[#F4F4F1] text-[#0E1230]">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:pl-[280px]">
        <OrgFormationsShell
          basePath="/dashboard/entreprise/formations"
          title="Devis, conventions et factures"
          lead="Tous les documents Byound, rangés par formation."
          variant="light"
          hideTabs
        >
          <OrgBillingHub />
        </OrgFormationsShell>
      </main>
    </div>
  );
}
