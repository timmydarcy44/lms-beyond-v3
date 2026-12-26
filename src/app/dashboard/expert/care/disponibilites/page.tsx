import { redirect } from "next/navigation";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default function ExpertCareDisponibilitesRedirect() {
  redirect(praticienPaths.disponibilites);
}
