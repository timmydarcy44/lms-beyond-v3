import Link from "next/link";

import { BusinessLeadButtons } from "@/components/edge-site/business/business-lead-modal";
import { PlateformeCycle } from "@/components/edge-site/plateforme/plateforme-cycle";
import { PlateformeHeroCarousel } from "@/components/edge-site/plateforme/plateforme-hero-carousel";
import { PlateformeLmsPhones } from "@/components/edge-site/plateforme/plateforme-lms-phones";
import { PlateformePrivacyTable } from "@/components/edge-site/plateforme/plateforme-privacy-table";
import { PlateformeSpaceTabs } from "@/components/edge-site/plateforme/plateforme-space-tabs";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  PLATEFORME_FAQ,
  PLATEFORME_LMS_POINTS,
  PLATEFORME_STEPS,
  PLATEFORME_TRUST,
} from "@/lib/plateforme/plateforme-hub";

const SOURCE_PAGE = "/business/gestion-competences";

export function PlateformeHubPage({ routes }: { routes: EdgeMarketingRoutes }) {
  return (
    <div className="overflow-x-hidden bg-white text-[#0B0F1E]">
      <section className="relative overflow-hidden bg-[#070C1C] px-5 pb-24 pt-28 text-white sm:px-8 lg:min-h-[860px] lg:px-0 lg:pb-28 lg:pt-32">
        <div className="relative flex max-w-none flex-col gap-10 lg:min-h-[640px] lg:flex-row lg:items-center lg:gap-0 lg:pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]">
          <div className="relative z-20 w-full shrink-0 lg:max-w-[420px] lg:pr-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
              LA PLATEFORME BYOUND
            </p>
            <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-[3.1rem]">
              Une plateforme.
              <br />
              Un espace par rôle.
              <br />
              <span className="bg-gradient-to-r from-[#C9C2FF] to-[#8DB8FF] bg-clip-text text-transparent">
                Les mêmes données.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-white/65">
              RH, managers, apprenants, tuteurs, formateurs : chacun a son espace, pensé pour ce qu’il doit faire.
              Évaluer, former, prouver et piloter les compétences, au même endroit.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <BusinessLeadButtons variant="dark" intents={["demo"]} sourcePage={SOURCE_PAGE} />
              <Link
                href="#espaces"
                className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Voir les espaces
              </Link>
            </div>
            <p className="mt-6 max-w-md text-sm text-white/45">Web et mobile · apprentissage neuroadapté</p>
          </div>
          <div className="relative min-h-[520px] min-w-0 flex-1 lg:h-[640px] lg:min-h-[640px] lg:-ml-8">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[180px] bg-gradient-to-r from-[#070C1C] via-[#070C1C]/75 to-transparent lg:block" />
            <PlateformeHeroCarousel pagePath={routes.businessPlateformeCompetences} />
          </div>
        </div>
      </section>

      <section className="-mt-8 bg-white px-5 pb-10 sm:px-8 lg:px-10" aria-label="Repères de confiance">
        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-3 rounded-[28px] border border-[#E4E5EC] bg-white p-4 shadow-[0_18px_50px_rgba(7,12,28,0.08)] sm:grid-cols-2 lg:grid-cols-4">
          {PLATEFORME_TRUST.map((item) => (
            <div key={item.title} className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="espaces" className="scroll-mt-24 bg-white px-5 pb-20 pt-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">Byound · plateformes</p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-[#0B0F1E] sm:text-5xl">
            Chacun son espace. Tout est relié.
          </h2>
          <p className="mt-4 max-w-3xl text-[1.05rem] leading-relaxed text-[#5C6378]">
            Quand un tuteur valide une mission, l’apprenant le voit, la compétence se met à jour, et le RH le retrouve
            dans son tableau de bord. Personne ne ressaisit rien.
          </p>
          <div className="mt-10">
            <PlateformeSpaceTabs routes={routes} />
          </div>
        </div>
      </section>

      <section id="lms" className="scroll-mt-24 bg-[#070C1C] px-5 py-20 text-white sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Le LMS neuroadapté</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              On n’apprend pas tous de la même façon. La plateforme s’adapte.
            </h2>
            <ul className="mt-10 space-y-5">
              {PLATEFORME_LMS_POINTS.map((item) => (
                <li key={item.title}>
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
          <PlateformeLmsPhones />
        </div>
      </section>

      <section id="cycle" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Évaluer, former, prouver, piloter.</h2>
          <div className="mt-10">
            <PlateformeCycle routes={routes} />
          </div>
        </div>
      </section>

      <section id="confidentialite" className="scroll-mt-24 bg-[#070C1C] px-5 py-20 text-white sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Chacun voit ce qu’il doit voir.</h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/60">
            Ce tableau reprend les droits réellement appliqués côté serveur. Les cases « partiel » sont expliquées sous
            chaque ligne.
          </p>
          <div className="mt-10">
            <PlateformePrivacyTable />
          </div>
        </div>
      </section>

      <section id="demarrer" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight">Opérationnel rapidement</h2>
            <ol className="mt-10 space-y-5">
              {PLATEFORME_STEPS.map((step) => (
                <li key={step.n} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B0F1E] text-xs font-semibold text-white">
                    {step.n}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#5C6378]">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <aside className="rounded-[28px] border border-[#E4E5EC] bg-[#EEF3FF] p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C6378]">Questions</p>
            <h2 className="mt-2 text-2xl font-semibold">Les questions qu’on nous pose le plus</h2>
            <div className="mt-6 space-y-5">
              {PLATEFORME_FAQ.map((item) => (
                <div key={item.question}>
                  <h3 className="text-sm font-semibold">{item.question}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C6378]">
                    {item.question === "Combien ça coûte ?" ? (
                      <>
                        Les tarifs sont présentés sur la page{" "}
                        <Link href={routes.tarifs} className="font-semibold text-[#0B0F1E] underline">
                          Tarifs
                        </Link>
                        .
                      </>
                    ) : (
                      item.answer
                    )}
                  </p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-[#070C1C] px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 rounded-[32px] bg-gradient-to-r from-[#6E5BFF] to-[#8B6CFF] px-8 py-12 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Voyons la plateforme ensemble.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">30 minutes de démo, sur vos vrais cas.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BusinessLeadButtons variant="violet" intents={["demo"]} sourcePage={SOURCE_PAGE} />
            <Link
              href={routes.tarifs}
              className="inline-flex min-h-12 items-center rounded-full border border-white/25 px-5 text-sm font-semibold text-white"
            >
              Voir les tarifs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
