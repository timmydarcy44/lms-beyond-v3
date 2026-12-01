import { BusinessHeroCarousel } from "@/components/edge-site/business/business-hero-carousel";
import { BusinessLeadButtons } from "@/components/edge-site/business/business-lead-modal";
import { BusinessNeedTabs } from "@/components/edge-site/business/business-need-tabs";
import { HubOpenBadges } from "@/components/edge-site/hub/hub-open-badges";
import { HubOutcomeCards, HubOutcomeLink, HubOutcomePills } from "@/components/edge-site/hub/hub-outcome-cards";
import type { BusinessHeroFormation } from "@/lib/business/business-hero-formations";
import {
  BUSINESS_BADGE_STEPS,
  BUSINESS_FINANCE_FAQ,
  BUSINESS_STEPS,
  BUSINESS_TRUST,
  publishedBusinessLogos,
  publishedBusinessTestimonials,
} from "@/lib/business/business-hub";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export function BusinessHubPage({
  routes,
  formations,
}: {
  routes: EdgeMarketingRoutes;
  formations: BusinessHeroFormation[];
}) {
  const testimonials = publishedBusinessTestimonials();
  const logos = publishedBusinessLogos();

  return (
    <div className="overflow-x-hidden bg-white text-[#0B0F1E]">
      <section className="relative overflow-hidden bg-[#070C1C] px-5 pb-24 pt-28 text-white sm:px-8 lg:min-h-[860px] lg:px-0 lg:pb-28 lg:pt-32">
        <div className="relative flex max-w-none flex-col gap-10 lg:min-h-[640px] lg:flex-row lg:items-center lg:gap-0 lg:pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]">
          <div className="relative z-20 w-full shrink-0 lg:max-w-[420px] lg:pr-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
              BYOUND BUSINESS · ORGANISME DE FORMATION
            </p>
            <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-[3.1rem]">
              Formez vos équipes.
              <br />
              Mesurez les progrès.
              <br />
              <span className="bg-gradient-to-r from-[#C9C2FF] to-[#8DB8FF] bg-clip-text text-transparent">
                Prouvez les résultats.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-white/65">
              Formations en IA, vente et management pour les entreprises. Un diagnostic de départ, des
              parcours sur mesure, et des compétences validées par des Open Badges.
            </p>
            <div className="mt-8">
              <BusinessLeadButtons variant="dark" />
            </div>
            <p className="mt-6 max-w-md text-sm text-white/45">
              Certifié Qualiopi · finançable par votre OPCO
            </p>
          </div>
          <div className="relative min-h-[520px] min-w-0 flex-1 lg:h-[640px] lg:min-h-[640px] lg:-ml-8">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[180px] bg-gradient-to-r from-[#070C1C] via-[#070C1C]/75 to-transparent lg:block" />
            <BusinessHeroCarousel items={formations} />
          </div>
        </div>
      </section>

      <section className="-mt-8 bg-white px-5 pb-10 sm:px-8 lg:px-10" aria-label="Repères de confiance">
        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-3 rounded-[28px] border border-[#E4E5EC] bg-white p-4 shadow-[0_18px_50px_rgba(7,12,28,0.08)] sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_TRUST.map((item) => (
            <div key={item.title} className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="besoins" className="scroll-mt-24 bg-white px-5 pb-20 pt-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">Byound Business</p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-[#0B0F1E] sm:text-5xl">
            De quoi vos équipes ont-elles besoin ?
          </h2>
          <div className="mt-10">
            <BusinessNeedTabs routes={routes} />
          </div>
        </div>
      </section>

      <HubOpenBadges
        content={{
          kicker: "Les Open Badges",
          title: "Une attestation dit que vos équipes étaient là. Un badge prouve ce qu’elles savent faire.",
          steps: [...BUSINESS_BADGE_STEPS],
          moreHref: routes.businessOpenBadges,
          moreLabel: "Les Open Badges pour les entreprises →",
          pill: "✓ Vérifiable en 1 clic",
          cardKicker: "Open Badge · niveau confirmé",
          cardTitle: "IA appliquée au business",
          cardSubtitle: "Claire M. · exemple",
          fields: [
            { label: "Délivré par", value: "Byound Business" },
            { label: "Validé par", value: "Expert du métier" },
            { label: "Critères", value: "Mise en pratique sur dossier réel" },
            { label: "Preuve", value: "Livrable validé" },
            { label: "Statut", value: "✓ Authentique, vérifié", accent: true },
          ],
          cardNote: "Carte d’exemple. Aucun titulaire réel n’est affiché ici.",
          primaryHref: routes.businessOpenBadges,
          primaryLabel: "Voir les Open Badges",
          secondaryHref: routes.businessOpenBadges,
          secondaryLabel: "Vérifier",
        }}
      />

      <HubOutcomeCards
        heading="Ce que vous obtenez."
        cards={[
          {
            n: "01",
            title: "Des formations finançables",
            body: "Organisme certifié Qualiopi. Financement au titre du plan de développement des compétences. On monte le dossier avec vous.",
            gradient: "linear-gradient(165deg,#12305C 0%,#071428 100%)",
            footer: <HubOutcomeLink href="#financement">Financer vos formations →</HubOutcomeLink>,
          },
          {
            n: "02",
            title: "Des résultats mesurés",
            body: "Un avant / après, des compétences validées, des écarts comblés. Lecture partagée RH et managers.",
            gradient: "linear-gradient(165deg,#145C3A 0%,#072418 100%)",
            footer: (
              <p className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-sm font-medium">
                Tableau de bord par équipe et par personne
              </p>
            ),
          },
          {
            n: "03",
            title: "Vos obligations RH suivies",
            body: "Entretiens de parcours professionnel, objectifs et historique daté, au même endroit.",
            gradient: "linear-gradient(165deg,#4A1868 0%,#1A0828 100%)",
            footer: <HubOutcomePills items={["Entretiens", "Objectifs", "Historique"]} />,
          },
        ]}
      />

      {testimonials.length ? (
        <section className="bg-[#0A1024] px-5 py-20 text-white sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9AA3BD]">Ils nous font confiance</p>
            <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <blockquote className="text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
                « {testimonials[0].quote} »
                <footer className="mt-6 text-sm font-normal text-[#9AA3BD]">
                  {testimonials[0].name}
                  {testimonials[0].role ? ` · ${testimonials[0].role}` : ""}
                  {testimonials[0].company ? ` · ${testimonials[0].company}` : ""}
                </footer>
              </blockquote>
              {logos.length ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {logos.map((logo) => (
                    <div key={logo.name} className="flex items-center justify-center rounded-2xl bg-white/5 px-4 py-6">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={logo.src} alt={logo.name} className="max-h-10 max-w-full object-contain" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section id="financement" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight">4 étapes, un interlocuteur</h2>
            <ol className="mt-10 space-y-5">
              {BUSINESS_STEPS.map((step) => (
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C6378]">Financement</p>
            <h2 className="mt-2 text-2xl font-semibold">Les questions qu’on nous pose le plus</h2>
            <div className="mt-6 space-y-5">
              {BUSINESS_FINANCE_FAQ.map((item) => (
                <div key={item.question}>
                  <h3 className="text-sm font-semibold">{item.question}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C6378]">{item.answer}</p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <BusinessLeadButtons variant="light" intents={["conseiller"]} />
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-[#070C1C] px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 rounded-[32px] bg-gradient-to-r from-[#6E5BFF] to-[#8B6CFF] px-8 py-12 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Parlons de vos équipes.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              30 minutes avec un conseiller pour parler de vos besoins.
            </p>
          </div>
          <BusinessLeadButtons variant="violet" />
        </div>
      </section>
    </div>
  );
}
