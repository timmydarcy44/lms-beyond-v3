"use client";

import { Suspense } from "react";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AnalyseEquipePage } from "@/components/radar-equipe/analyse-equipe-page";

export default function EquipeInsightPage() {
  return (
    <div className="min-h-screen bg-transparent text-white">
      <EnterpriseSidebar />
      <main className="relative min-h-screen px-4 py-8 sm:px-6 lg:px-10">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-[28px] bg-white/10" />}>
          <AnalyseEquipePage />
        </Suspense>
      </main>
    </div>
  );
}
