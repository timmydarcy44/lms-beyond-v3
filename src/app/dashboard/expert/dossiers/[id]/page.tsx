import { redirect } from "next/navigation";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default async function ExpertCareClientRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(praticienPaths.dossier(id));
}
