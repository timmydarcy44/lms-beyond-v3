import { getServiceRoleClient } from "@/lib/supabase/server";
import { SURMESURE_SELECT, type SurMesureCourse } from "@/lib/training-courses/surmesure";

const MIGRATION_HINT =
  "Migration propositions Sur-mesure non appliquée (proposed_at). Appliquez supabase/migrations/20261201120000_surmesure_client_proposal.sql";

export function isProposalMigrationError(message: string | null | undefined): boolean {
  return /proposed_at|proposal_status|proposal_change_request|training_course_proposal_notes/i.test(
    message ?? "",
  );
}

export function proposalStatusLabel(status: string | null | undefined): string {
  if (status === "change_requested") return "Modification demandée";
  if (status === "proposed") return "Proposée";
  if (status === "draft") return "Brouillon";
  return "Non proposée";
}

export function formatProposalDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export async function listProposedSurMesureForOrg(
  orgId: string,
): Promise<{ courses: SurMesureCourse[]; error?: string }> {
  const service = getServiceRoleClient();
  if (!service) return { courses: [], error: "Service indisponible" };

  const { data, error } = await service
    .from("training_courses")
    .select(SURMESURE_SELECT)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .not("proposed_at", "is", null)
    .order("proposed_at", { ascending: false });

  if (error) {
    if (isProposalMigrationError(error.message)) {
      return { courses: [], error: MIGRATION_HINT };
    }
    return { courses: [], error: error.message };
  }

  return { courses: (data ?? []) as SurMesureCourse[] };
}

export async function getProposedSurMesureForOrg(
  orgId: string,
  courseId: string,
): Promise<{ course: SurMesureCourse | null; error?: string }> {
  const service = getServiceRoleClient();
  if (!service) return { course: null, error: "Service indisponible" };

  const { data, error } = await service
    .from("training_courses")
    .select(SURMESURE_SELECT)
    .eq("id", courseId)
    .eq("organization_id", orgId)
    .eq("source", "surmesure")
    .not("proposed_at", "is", null)
    .maybeSingle();

  if (error) {
    if (isProposalMigrationError(error.message)) {
      return { course: null, error: MIGRATION_HINT };
    }
    return { course: null, error: error.message };
  }

  return { course: (data as SurMesureCourse | null) ?? null };
}
