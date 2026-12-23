import { Suspense } from "react";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AssemblerModulesBoard } from "@/components/entreprise/assembler-modules-board";
import { filterRealEntrepriseEmployees } from "@/lib/entreprise/demo-employee-id";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EntrepriseDemanderParcoursModulesPage() {
  const { orgId } = await requireEntrepriseOrgId(
    "/dashboard/entreprise/formations/demander-surmesure/modules",
  );
  const service = getServiceRoleClient();
  const employeesQuery = service
    ? await service
        .from("employees")
        .select("id, first_name, last_name, email, job_title, department")
        .eq("company_id", orgId)
        .order("last_name", { ascending: true })
    : { data: [] as Array<{
        id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
        job_title: string | null;
        department?: string | null;
      }> };

  let rows = employeesQuery.data ?? [];
  if (service && "error" in employeesQuery && employeesQuery.error) {
    const fallback = await service
      .from("employees")
      .select("id, first_name, last_name, email, job_title")
      .eq("company_id", orgId)
      .order("last_name", { ascending: true });
    rows = (fallback.data ?? []).map((row) => ({ ...row, department: null }));
  }

  const collaborators = filterRealEntrepriseEmployees(rows);

  return (
    <div className="flex min-h-screen bg-transparent text-[#0B1220]">
      <EnterpriseSidebar />
      <main className="min-h-screen min-w-0 flex-1">
        <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10">
          <Suspense
            fallback={
              <div className="grid gap-4 min-[760px]:grid-cols-2 min-[1400px]:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-[240px] animate-pulse rounded-[22px] bg-[#E9EBF2]" />
                ))}
              </div>
            }
          >
            <AssemblerModulesBoard collaborators={collaborators} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
