import type { Metadata } from "next";
import { AddPraticienDialog } from "@/components/control/care/add-praticien-dialog";
import { isCareDemoEmail, isCareDemoExpertId } from "@/lib/care/demo-profiles";
import { getAdminExperts } from "@/lib/queries/admin-experts";
import { ExpertsDirectory } from "@/app/super/experts/experts-directory";

export const metadata: Metadata = {
  title: "Praticiens Care | Byound Control",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; ajouter?: string }>;

export default async function SuperCarePraticiensPage({ searchParams }: { searchParams?: SearchParams }) {
  const params = await searchParams;
  const experts = (await getAdminExperts(null)).filter(
    (expert) =>
      expert.is_care_expert === true ||
      isCareDemoExpertId(expert.id) ||
      isCareDemoEmail(expert.email),
  );
  return (
    <ExpertsDirectory
      experts={experts}
      activeFilter={params?.status ?? "all"}
      startAdd={params?.ajouter === "1"}
      title="Praticiens"
      subtitle="Chaque praticien créé ici a accès à /dashboard/praticien (cabinet, agenda, clients, facturation)."
      hideExtras
      basePath="/super/care/praticiens"
      actions={<AddPraticienDialog initialOpen={params?.ajouter === "1"} />}
    />
  );
}
