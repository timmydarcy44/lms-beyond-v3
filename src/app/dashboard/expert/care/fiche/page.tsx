import { redirect } from "next/navigation";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default function CareFichePage() {
  redirect(`${praticienPaths.profile}?edit=1#byound-care`);
}
