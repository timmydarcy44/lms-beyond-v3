import { notFound } from "next/navigation";
import { EntrepriseCatalogTrainingClient } from "@/components/entreprise/entreprise-catalog-training-client";
import { BUSINESS_TRAINING_ITEMS } from "@/lib/enterprise/business-training-catalog";
import { resolveBusinessCatalogCourse } from "@/lib/entreprise/resolve-business-catalog-course";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EntrepriseCatalogTrainingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireEntrepriseOrgId(`/dashboard/entreprise/formations/demander/${id}`);
  const item = BUSINESS_TRAINING_ITEMS.find((entry) => entry.id === id);
  if (!item) notFound();

  const course = await resolveBusinessCatalogCourse(getServiceRoleClient(), item);
  return <EntrepriseCatalogTrainingClient item={item} course={course} />;
}
