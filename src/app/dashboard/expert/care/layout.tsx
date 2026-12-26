import { redirect } from "next/navigation";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default function CareExpertLayout({ children }: { children: React.ReactNode }) {
  void children;
  redirect(praticienPaths.home);
}
