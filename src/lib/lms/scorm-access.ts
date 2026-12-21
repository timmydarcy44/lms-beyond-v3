import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { getServerClient } from "@/lib/supabase/server";
import { SCORM_BUCKET } from "@/lib/lms/import-scorm-course";
import { normalizePackagePath } from "@/lib/lms/scorm-package";

export async function authorizeScormCourse(
  service: SupabaseClient,
  courseId: string,
): Promise<{ ok: true; orgId: string; userId: string } | { ok: false; status: number; error: string }> {
  const supabase = await getServerClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!user?.id) return { ok: false, status: 401, error: "Non authentifié" };

  const { data: course } = await service.from("courses").select("id, org_id").eq("id", courseId).maybeSingle();
  if (!course) return { ok: false, status: 404, error: "Formation introuvable" };
  const orgId = String(course.org_id ?? "");

  const gate = await requireSuperAdmin();
  if (gate.ok) return { ok: true, orgId, userId: user.id };

  const { data: profile } = await service.from("profiles").select("company_id").eq("id", user.id).maybeSingle();
  if (orgId && profile?.company_id && String(profile.company_id) === orgId) {
    return { ok: true, orgId, userId: user.id };
  }

  const { data: enrolled } = await service
    .from("enrollments")
    .select("id")
    .eq("course_id", courseId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (enrolled) return { ok: true, orgId, userId: user.id };

  return { ok: false, status: 403, error: "Accès refusé à ce package SCORM." };
}

export function scormObjectPath(orgId: string, courseId: string, filePath: string): string | null {
  const safe = normalizePackagePath(filePath);
  if (!safe || safe.includes("..")) return null;
  return `${orgId}/${courseId}/content/${safe}`;
}

export { SCORM_BUCKET };
