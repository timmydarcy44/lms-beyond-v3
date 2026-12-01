import Link from "next/link";

import { HubOpenBadges } from "@/components/edge-site/hub/hub-open-badges";
import { HubOutcomeCards, HubOutcomeLink } from "@/components/edge-site/hub/hub-outcome-cards";
import { MetalBadgeCard } from "@/components/openbadges/metal-badge-card";
import { ParticuliersCatalogStrip } from "@/components/edge-site/particuliers/particuliers-catalog-strip";
import { ParticuliersHeroCarousel } from "@/components/edge-site/particuliers/particuliers-hero-carousel";
import { ParticuliersLeadButtons } from "@/components/edge-site/particuliers/particuliers-lead-modal";
import { ParticuliersProjectTabs } from "@/components/edge-site/particuliers/particuliers-project-tabs";
import {
  buildCatalogHref,
  catalogThemes,
  courseDetailHref,
  inferParticulierFormat,
  minPriceLabel,
} from "@/lib/particuliers/catalog-format";
import type { ParticuliersHeroFormation } from "@/lib/particuliers/particuliers-hero-formations";
import {
  PARTICULIERS_BADGE_STEPS,
  PARTICULIERS_FINANCE_FAQ,
  PARTICULIERS_PROJECTS,
  PARTICULIERS_STEPS,
  PARTICULIERS_TRUST,
  parcoursHref,
  projectCourseLinks,
  publishedParticuliersTestimonials,
} from "@/lib/particuliers/particuliers-hub";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

export function ParticuliersHubPage({
  routes,
  formations,
  courses,
  featured,
  verifiedBadgeCount,
}: {
  routes: EdgeMarketingRoutes;
  formations: ParticuliersHeroFormation[];
  courses: TrainingCoursePublic[];
  featured: TrainingCoursePublic[];
  verifiedBadgeCount: number;
}) {
  const catalogHref = routes.onlineFormations;
  const courts = courses.filter((course) => inferParticulierFormat(course) === "court");
  const intensifs = courses.filter((course) => inferParticulierFormat(course) === "intensif");
  const courtPrice = minPriceLabel(courts);
  const testimonials = publishedParticuliersTestimonials();
  const coursesByProject = Object.fromEntries(
    PARTICULIERS_PROJECTS.map((project) => [project.id, projectCourseLinks(courses, project.id)]),
  );
  const pill =
    verifiedBadgeCount > 0 ? `✓ ${verifiedBadgeCount} badge${verifiedBadgeCount > 1 ? "s" : ""} vérifié${verifiedBadgeCount > 1 ? "s" : ""}` : "";

  return (
    <div className="overflow-x-hidden bg-white text-[#0B0F1E]">
      <section className="relative overflow-hidden bg-[#070C1C] px-5 pb-24 pt-28 text-white sm:px-8 lg:min-h-[860px] lg:px-0 lg:pb-28 lg:pt-32">
        <div className="relative flex max-w-none flex-col gap-10 lg:min-h-[640px] lg:flex-row lg:items-center lg:gap-0 lg:pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]">
          <div className="relative z-20 w-full shrink-0 lg:max-w-[420px] lg:pr-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
              BYOUND · POUR LES PARTICULIERS
            </p>
            <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-[3.1rem]">
              Formez-vous.
              <br />
              Changez de cap.
              <br />
              <span className="bg-gradient-to-r from-[#C9C2FF] to-[#8DB8FF] bg-clip-text text-transparent">
                Prouvez-le.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-white/65">
              Des modules de 2-3 h en ligne pour apprendre une compétence, et des formations intensives d&apos;une
              semaine pour changer de niveau. En IA, no-code, vente et management, avec des badges pour le prouver.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={catalogHref}
                className="inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
              >
                Voir le catalogue →
              </Link>
              <ParticuliersLeadButtons variant="ghost-dark" />
            </div>
            <p className="mt-6 max-w-md text-sm text-white/45">
              Certifié Qualiopi · financements possibles selon votre situation
            </p>
          </div>
          <div className="relative min-h-[520px] min-w-0 flex-1 lg:h-[640px] lg:min-h-[640px] lg:-ml-8">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[180px] bg-gradient-to-r from-[#070C1C] via-[#070C1C]/75 to-transparent lg:block" />
            <ParticuliersHeroCarousel items={formations} />
          </div>
        </div>
      </section>

      <section className="-mt-8 bg-white px-5 pb-10 sm:px-8 lg:px-10" aria-label="Repères de confiance">
        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-3 rounded-[28px] border border-[#E4E5EC] bg-white p-4 shadow-[0_18px_50px_rgba(7,12,28,0.08)] sm:grid-cols-2 lg:grid-cols-4">
          {PARTICULIERS_TRUST.map((item) => (
            <div key={item.title} className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <ParticuliersCatalogStrip
        catalogHref={catalogHref}
        count={courses.length}
        featured={featured}
        themes={catalogThemes(courses)}
        courses={courses}
      />

      <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Quelques heures ou une semaine ?</h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            <article className="rounded-[28px] border border-[#E4E5EC] bg-[#F7F6F2] p-7 sm:p-8">
              <span className="rounded-full bg-[#2D7BE0] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                2 à 3 h · en ligne
              </span>
              <h3 className="mt-5 text-2xl font-semibold">Formations courtes</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5C6378]">
                Une compétence, quelques heures, à votre rythme. Style modules en ligne : vous commencez dès
                l&apos;accès ouvert.
              </p>
              {courts.length ? (
                <ul className="mt-5 space-y-1.5 text-sm font-medium">
                  {courts.slice(0, 3).map((course) => (
                    <li key={course.id}>
                      <Link href={courseDetailHref(course)} className="hover:underline">
                        {course.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <ul className="mt-6 space-y-2 text-sm text-[#0B0F1E]">
                <li>✓ À votre rythme, accès immédiat</li>
                <li>✓ Un badge à la clé</li>
                {courtPrice ? <li>✓ {courtPrice}</li> : null}
              </ul>
              <Link
                href={buildCatalogHref(catalogHref, { format: "court" })}
                className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold"
              >
                Voir les formations courtes →
              </Link>
            </article>
            <article className="rounded-[28px] bg-[#070C1C] p-7 text-white sm:p-8">
              <span className="rounded-full bg-[#1E8E4E] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
                5 jours · petit groupe
              </span>
              <h3 className="mt-5 text-2xl font-semibold">Formations intensives</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                Une semaine pour changer de niveau. Petit groupe, à Caen ou à distance en direct — par exemple le
                no-code.
              </p>
              {intensifs.length ? (
                <ul className="mt-5 space-y-1.5 text-sm font-medium">
                  {intensifs.slice(0, 3).map((course) => (
                    <li key={course.id}>
                      <Link href={courseDetailHref(course)} className="hover:underline">
                        {course.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <ul className="mt-6 space-y-2 text-sm text-white/85">
                <li>✓ En présentiel à Caen ou à distance en direct</li>
                <li>✓ Un projet réel + badge validé par un expert</li>
                <li>✓ Finançable selon votre situation</li>
              </ul>
              <Link
                href={buildCatalogHref(catalogHref, { format: "intensif" })}
                className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-white"
              >
                Voir les prochaines sessions →
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section id="projet" className="scroll-mt-24 bg-white px-5 pb-20 pt-4 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">Votre projet</p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Quel est votre projet ?</h2>
          <div className="mt-10">
            <ParticuliersProjectTabs
              coursesByProject={coursesByProject}
              parcoursHref={parcoursHref(routes)}
            />
          </div>
        </div>
      </section>

      <HubOpenBadges
        content={{
          kicker: "Votre passeport de compétences",
          title: "Un CV dit ce que vous avez fait. Votre passeport prouve ce que vous savez faire.",
          steps: [...PARTICULIERS_BADGE_STEPS],
          moreHref: routes.particulierOpenBadges,
          moreLabel: "Les Open Badges →",
          pill,
          cardKicker: "Passeport de compétences",
          cardTitle: "Passeport de compétences",
          cardSubtitle: "Preuves vérifiables",
          fields: [],
          visual: (
            <div className="relative mx-auto max-w-md">
              <div
                className="pointer-events-none absolute -inset-8 rounded-full bg-[#6E5BFF]/35 blur-3xl"
                aria-hidden
              />
              <div className="relative rotate-[-6deg]">
                <MetalBadgeCard
                  titre="Passeport de compétences"
                  sousTitre="Byound"
                  titulaire="Vous"
                  date="Vérifiable"
                />
              </div>
            </div>
          ),
          primaryHref: routes.particulierOpenBadges,
          primaryLabel: "Voir les Open Badges",
          secondaryHref: routes.particulierOpenBadges,
          secondaryLabel: "Vérifier un badge",
        }}
      />

      <HubOutcomeCards
        heading="Ce que vous obtenez."
        cards={[
          {
            n: "01",
            title: "Une formation reconnue",
            body: "Organisme certifié Qualiopi. Financements possibles selon la formation et votre situation.",
            gradient: "linear-gradient(165deg,#12305C 0%,#071428 100%)",
            footer: <HubOutcomeLink href={routes.financement}>Financer ma formation →</HubOutcomeLink>,
          },
          {
            n: "02",
            title: "Des compétences prouvées",
            body: "Un badge vérifiable, ajouté à votre passeport. Pas seulement une attestation de présence.",
            gradient: "linear-gradient(165deg,#145C3A 0%,#072418 100%)",
          },
          {
            n: "03",
            title: "Un conseiller à vos côtés",
            body: "Du choix de la formation jusqu’aux offres d’emploi, quand votre projet le demande.",
            gradient: "linear-gradient(165deg,#4A1868 0%,#1A0828 100%)",
          },
        ]}
      />

      {testimonials.length ? (
        <section className="bg-[#0A1024] px-5 py-20 text-white sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9AA3BD]">Ils ont changé de cap</p>
            <blockquote className="mt-8 max-w-3xl text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
              « {testimonials[0].quote} »
              <footer className="mt-6 text-sm font-normal text-[#9AA3BD]">
                {testimonials[0].name}
                {testimonials[0].fromRole && testimonials[0].toRole
                  ? ` · ${testimonials[0].fromRole} → ${testimonials[0].toRole}`
                  : ""}
              </footer>
            </blockquote>
          </div>
        </section>
      ) : null}

      <section id="financement" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight">4 étapes, à votre rythme</h2>
            <ol className="mt-10 space-y-5">
              {PARTICULIERS_STEPS.map((step) => (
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
              {PARTICULIERS_FINANCE_FAQ.map((item) => (
                <div key={item.question}>
                  <h3 className="text-sm font-semibold">{item.question}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C6378]">{item.answer}</p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <ParticuliersLeadButtons variant="light" />
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-[#070C1C] px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 rounded-[32px] bg-gradient-to-r from-[#6E5BFF] to-[#8B6CFF] px-8 py-12 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Votre prochain cap commence ici.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Parcourez le catalogue, ou parlez-en d’abord avec un conseiller.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={catalogHref}
              className="inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
            >
              Voir le catalogue →
            </Link>
            <ParticuliersLeadButtons variant="violet" />
          </div>
        </div>
      </section>
    </div>
  );
}
