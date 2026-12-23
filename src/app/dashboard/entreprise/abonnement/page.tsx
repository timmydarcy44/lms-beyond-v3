"use client";

import Link from "next/link";
import { ENTREPRISE_H1_CLASS } from "@/lib/entreprise/styles";
import {
  LIST_LEARNING_UNIT_CENTS,
  RECRUITMENT_PLANS,
  RH_BANDS,
  formatEurHt,
} from "@/lib/edge-site/pricing";
import { Check } from "lucide-react";

const RH_FROM = RH_BANDS[0]!;
const RECRUIT_FROM = RECRUITMENT_PLANS[0]!;

const MODULES = [
  {
    name: "Byound RH",
    tagline: "Pilotez les compétences.",
    price: `À partir de ${formatEurHt(RH_FROM.monthlyCents!)} HT / mois`,
    detail: "Forfait par tranche d’effectif, engagement 12 mois.",
    items: ["Cartographie des compétences", "Évaluations collaborateurs", "Analytics RH", "Open Badges"],
  },
  {
    name: "Byound Learning",
    tagline: "Transformez l'apprentissage.",
    price: `Tarif standard ${formatEurHt(LIST_LEARNING_UNIT_CENTS)} HT / apprenant / mois`,
    detail: "Dégressivité selon le volume. Sans bibliothèque de contenus Byound.",
    items: ["LMS intelligent", "Byound AI", "Gamification", "Learning Analytics"],
  },
  {
    name: "Byound Recruitment",
    tagline: "Recrutez au-delà du CV.",
    price: `À partir de ${formatEurHt(RECRUIT_FROM.monthlyCents)} HT / mois`,
    detail: "Forfait organisation. Essential, Pro ou Enterprise.",
    items: ["ATS intégré", "Matching par compétences", "Évaluation des candidats", "Vivier de talents"],
  },
] as const;

export default function EntrepriseAbonnementPage() {
  return (
    <div className="min-h-screen bg-transparent text-gray-900">
      <main className="px-4 py-8 sm:px-6 lg:px-10">
        <header className="mb-8 max-w-4xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-500">Abonnement</p>
          <h1 className={`mt-2 text-left ${ENTREPRISE_H1_CLASS}`}>Tarifs & abonnement</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C3CBF0]">
            RH, Learning et Recruitment s’achètent seuls ou ensemble. Configurez votre offre, puis un conseiller
            finalise l’accès.
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-3">
          {MODULES.map((mod) => (
            <article key={mod.name} className="flex flex-col rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-950">{mod.name}</h2>
              <p className="mt-2 text-sm text-gray-500">{mod.tagline}</p>
              <p className="mt-6 text-lg font-extrabold tracking-tight text-gray-950">{mod.price}</p>
              <p className="mt-1 text-xs text-gray-400">{mod.detail}</p>
              <ul className="mt-5 flex-1 space-y-2">
                {mod.items.map((item) => (
                  <li key={item} className="flex gap-2 text-sm text-gray-600">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <p className="mt-6 text-sm text-gray-500">Tarifs HT avec engagement annuel. Sans engagement : +20 %.</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/tarifs#configurateur"
            className="inline-flex h-11 items-center justify-center rounded-full bg-violet-600 px-5 text-sm font-semibold text-white"
          >
            Configurer mon abonnement
          </Link>
          <a
            href="mailto:contact@byound.fr?subject=Abonnement%20Byound"
            className="inline-flex h-11 items-center justify-center rounded-full border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-800"
          >
            Parler à un expert
          </a>
        </div>
      </main>
    </div>
  );
}
