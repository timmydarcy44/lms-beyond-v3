import Link from "next/link";

import { EdgePremiumButton } from "@/components/edge-site/premium/edge-premium-button";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole/alternative-bts");
}

export default function AlternativeBtsPage() {
  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <div className="bg-[#070b1f] text-white">
        <section className="px-5 pb-16 pt-28 sm:px-8 lg:px-10 lg:pb-24 lg:pt-36">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
              Byound School · Caen et Le Havre
            </p>
            <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl">
              Alternative au BTS NDRC et au BTS MCO à Caen et au Havre
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              Byound School ne délivre pas de BTS. Vous préparez des titres RNCP en alternance
              (NTC, MEM, REM, RDC), avec des spécialités IA, management, retail, sport ou
              immobilier — à Caen et au Havre.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <EdgePremiumButton href="/ecole/candidater" variant="white" shape="revolut">
                Candidater
              </EdgePremiumButton>
              <EdgePremiumButton href="/ecole" variant="outline-white" shape="revolut">
                Voir les cursus
              </EdgePremiumButton>
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 px-5 py-16 sm:px-8 lg:px-10">
          <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-2">
            <article>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                BTS NDRC à Caen et au Havre
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/65 sm:text-base">
                Le BTS NDRC (Négociation et digitalisation de la relation client) est souvent
                cherché à Caen et au Havre. Chez Byound, l’équivalent métier est un titre
                Négociateur technico-commercial ou Responsable de développement commercial, avec
                une spécialité (IA, sport, immobilier, growth…).
              </p>
              <Link
                href="/ecole/ntc/ai-business"
                className="mt-6 inline-flex text-sm font-semibold text-white underline-offset-4 hover:underline"
              >
                Voir AI Business (NTC)
              </Link>
            </article>
            <article>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                BTS MCO à Caen et au Havre
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/65 sm:text-base">
                Le BTS MCO (Management commercial opérationnel) correspond, chez Byound, au titre
                Manager d’établissement marchand : magasin, merchandising, luxe ou sport retail,
                en alternance à Caen et au Havre.
              </p>
              <Link
                href="/ecole/mem/retail-experience"
                className="mt-6 inline-flex text-sm font-semibold text-white underline-offset-4 hover:underline"
              >
                Voir Retail Experience (MEM)
              </Link>
            </article>
          </div>
        </section>
      </div>
    </EdgePremiumShell>
  );
}
