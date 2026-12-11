import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureLearnerProfileByEmail } from "@/lib/formation-dossier/ensure-learner";

export type DossierEmployee = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  job_title?: string | null;
};

export function employeeDevisLabel(emp: DossierEmployee) {
  const name = [emp.first_name, emp.last_name].filter(Boolean).join(" ").trim();
  if (name && emp.email) return `${name} <${emp.email}>`;
  return name || emp.email || emp.id;
}

export async function attachEmployeesToDossier(
  service: SupabaseClient,
  params: {
    dossierId: string;
    organizationId: string;
    employees: DossierEmployee[];
  },
) {
  for (const emp of params.employees) {
    const email = String(emp.email ?? "").trim().toLowerCase();
    if (!email.includes("@")) continue;
    try {
      const learner = await ensureLearnerProfileByEmail(service, {
        email,
        firstName: emp.first_name,
        lastName: emp.last_name,
        organizationId: params.organizationId,
        jobTitle: emp.job_title,
      });
      await service.from("formation_participants").upsert(
        {
          dossier_id: params.dossierId,
          profile_id: learner.profileId,
          job_title: emp.job_title ?? null,
        },
        { onConflict: "dossier_id,profile_id" },
      );
    } catch (err) {
      console.warn(
        "[attach-employees]",
        emp.email,
        err instanceof Error ? err.message : err,
      );
    }
  }
}
