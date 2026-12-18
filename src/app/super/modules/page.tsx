import type { Metadata } from "next";
import { Suspense } from "react";
import { SuperTrainingCoursesManager } from "@/components/super-admin/super-training-courses-manager";

export const metadata: Metadata = {
  title: "Gestion des modules | Super Admin",
  description: "Fiches modules Byound — même CMS que le catalogue.",
};

export const dynamic = "force-dynamic";

export default function SuperModulesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Chargement du studio…</div>}>
      <SuperTrainingCoursesManager catalog="modules" />
    </Suspense>
  );
}
