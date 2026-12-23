"use client";

import Link from "next/link";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";

export default function TalentRadarPage() {
  return (
    <div className="min-h-screen bg-transparent text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen px-8 py-10">
        <div className="space-y-8">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-extrabold tracking-[-0.5px]">Équipe Insight</h1>
              <p className="mt-1 text-[13px] text-white/60">Profils compatibles avec vos offres</p>
            </div>
            <Link
              href="/dashboard/entreprise/offres"
              className="rounded-full bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black"
            >
              + Déposer une offre
            </Link>
          </header>

          <section className="rounded-[24px] border border-white/10 bg-white/5 px-6 py-16 text-center">
            <p className="text-lg font-semibold">Aucun profil à afficher</p>
            <p className="mt-2 text-sm text-white/60">
              Le matching affichera ici les candidatures réelles liées à vos offres.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
