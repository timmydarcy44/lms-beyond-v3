import { NextResponse } from "next/server";
import { BUSINESS_TRAINING_ITEMS } from "@/lib/enterprise/business-training-catalog";
import { businessCatalogCoverMap } from "@/lib/entreprise/match-business-catalog-cover";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { fetchPublicTrainingCourses } from "@/lib/training-courses/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const service = getServiceRoleClient();
  const [entreprise, all] = await Promise.all([
    fetchPublicTrainingCourses(service, "entreprise"),
    fetchPublicTrainingCourses(service),
  ]);
  const seen = new Set<string>();
  const courses = [...entreprise, ...all].filter((course) => {
    const key = String(course.slug || course.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const covers = businessCatalogCoverMap(BUSINESS_TRAINING_ITEMS, courses);
  return NextResponse.json({ covers });
}
