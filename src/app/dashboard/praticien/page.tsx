import { PraticienCareHome } from "@/components/praticien/praticien-care-home";
import { loadPraticienHome } from "@/lib/praticien/load-praticien-home";

export const dynamic = "force-dynamic";

export default async function PraticienDashboardPage() {
  const data = await loadPraticienHome();
  return <PraticienCareHome data={data} />;
}
