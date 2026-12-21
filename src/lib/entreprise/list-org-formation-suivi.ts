import { getServiceRoleClient } from "@/lib/supabase/server";
import {
  clientSuiviKind,
  clientSuiviNote,
  clientSuiviStepFromDossierStatus,
  type OrgFormationSuiviItem,
} from "@/lib/entreprise/client-formation-suivi";

export async function listOrgFormationSuivi(
  orgId: string,
): Promise<{ items: OrgFormationSuiviItem[]; error?: string }> {
  const service = getServiceRoleClient();
  if (!service) return { items: [], error: "Service indisponible" };

  const { data, error } = await service
    .from("formation_dossiers")
    .select("id, course_title, source, status, notes, created_at, training_course_id")
    .eq("organization_id", orgId)
    .in("source", ["dashboard_request", "surmesure_request", "site_request"])
    .order("created_at", { ascending: false })
    .limit(80);

  if (error) return { items: [], error: error.message };

  const items: OrgFormationSuiviItem[] = (data ?? []).map((row) => {
    const { kind, kindLabel } = clientSuiviKind(row);
    const step = clientSuiviStepFromDossierStatus(String(row.status ?? ""));
    const id = String(row.id);
    return {
      id,
      title: String(row.course_title ?? "").trim() || "Formation",
      kind,
      kindLabel,
      createdAt: row.created_at ? String(row.created_at) : null,
      step,
      note: clientSuiviNote(step),
      trainingCourseId: row.training_course_id ? String(row.training_course_id) : null,
      href: `/dashboard/entreprise/formations/suivi/${id}`,
    };
  });

  return { items };
}
