import { getServiceRoleClient } from "@/lib/supabase/server";
import { SURMESURE_SELECT, type SurMesureCourse } from "@/lib/training-courses/surmesure";
import {
  isProposalMigrationError,
  proposalMigrationHint,
} from "@/lib/training-courses/surmesure-proposals";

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
      return { courses: [], error: proposalMigrationHint() };
    }
    return { courses: [], error: error.message };
  }

  return { courses: (data ?? []) as SurMesureCourse[] };
}

export async function getOrgSurMesureCourseForOrg(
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
    .maybeSingle();

  if (error) {
    if (isProposalMigrationError(error.message)) {
      return { course: null, error: proposalMigrationHint() };
    }
    return { course: null, error: error.message };
  }

  return { course: (data as SurMesureCourse | null) ?? null };
}

export async function getProposedSurMesureForOrg(
  orgId: string,
  courseId: string,
): Promise<{ course: SurMesureCourse | null; error?: string }> {
  const result = await getOrgSurMesureCourseForOrg(orgId, courseId);
  if (result.error || !result.course) return result;
  if (!result.course.proposed_at) return { course: null };
  return result;
}
