import Link from "next/link";

import { AlternativeBtsBrochureForm } from "@/components/edge-site/ecole/alternative-bts-brochure-form";
import { EcoleHeroCarousel } from "@/components/edge-site/ecole/ecole-hero-carousel";
import { EcoleOpenBadges } from "@/components/edge-site/ecole/ecole-open-badges";
import { EcoleTestimonials } from "@/components/edge-site/ecole/ecole-testimonials";
import { EcoleUniverseBento } from "@/components/edge-site/ecole/ecole-universe-bento";
import { HubOutcomeCards, HubOutcomeLink } from "@/components/edge-site/hub/hub-outcome-cards";
import { EdgePremiumButton } from "@/components/edge-site/premium/edge-premium-button";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  QUALIOPI_CERTIFICATE_MENTION,
  SCHOOL_PARENTS_FAQ,
  SCHOOL_RNCP,
  SCHOOL_SPECIALTIES,
  publishedSchoolTestimonials,
  schoolSpecialtiesByUniverse,
  type SchoolSpecialty,
  type SchoolUniverse,
} from "@/lib/ecole/school-specialties";

const STEPS = [
  {
    n: "01",
    title: "Vous vous inscrivez",
    body: "Dossier en ligne, sans concours. Vous répondez à un challenge lié à la filière choisie.",
  },
  {
    n: "02",
    title: "On se rencontre, vous passez les tests Byound",
    body: "Un échange avec l’équipe, puis nos tests — conçus et détenus par Byound — pour voir comment vous fonctionnez, et si le métier vous va.",
  },
  {
    n: "03",
    title: "On match avec nos offres d’alternance",
    body: "On croise votre profil avec les entreprises qui recrutent en apprentissage. Pas besoin d’avoir déjà une entreprise pour commencer.",
  },
  {
    n: "04",
    title: "Vous signez avec l’entreprise",
    body: "Contrat d’apprentissage, rentrée, cours et poste. Vous êtes rémunéré·e.",
  },
] as const;

type Props = {
  routes: EdgeMarketingRoutes;
  specialties?: SchoolSpecialty[];
  universeFilter?: SchoolUniverse | null;
};

export function EcoleHubPage({
  routes,
  specialties = SCHOOL_SPECIALTIES,
  universeFilter = null,
}: Props) {
  const ntc = SCHOOL_RNCP.NTC;
  const mem = SCHOOL_RNCP.MEM;
  const rpms = SCHOOL_RNCP.RPMS;
  const sama = SCHOOL_RNCP.SAMA;
  const testimonials = publishedSchoolTestimonials();
  const filtered = universeFilter ? schoolSpecialtiesByUniverse(universeFilter, specialties) : [];
  const rncpLinks = [ntc, mem, rpms, sama].filter(Boolean) as Array<{ code: string; href: string }>;

  return (
    <div className="overflow-x-hidden bg-white text-[#0B0F1E]">
      <section className="relative overflow-hidden bg-[#070C1C] px-5 pb-24 pt-28 text-white sm:px-8 lg:min-h-[860px] lg:px-0 lg:pb-28 lg:pt-32">
        <div className="relative flex max-w-none flex-col gap-10 lg:min-h-[640px] lg:flex-row lg:items-center lg:gap-0 lg:pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]">
            <div className="relative z-20 w-full shrink-0 lg:max-w-[420px] lg:pr-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
              BYOUND SCHOOL · CAEN ET LE HAVRE
            </p>
            <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-[3.55rem]">
              Apprends un métier.
              <br />
              Prouve-le.
              <br />
              <span className="bg-gradient-to-r from-[#C9C2FF] to-[#8DB8FF] bg-clip-text text-transparent">
                Dès la première année.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-white/65">
              L’école en alternance du commerce, du retail et du management. Titres reconnus par
              l’État, de Bac+2 à Bac+3, une entreprise dès la rentrée et des compétences prouvées
              par des Open Badges.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <EdgePremiumButton href={routes.ecoleCandidater} variant="white" shape="pill">
                Candidater
              </EdgePremiumButton>
              <a
                href="#specialites"
                className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Découvrir les cursus
              </a>
            </div>
            <p className="mt-6 max-w-md text-sm text-white/45">
              Rentrée septembre 2027 · candidatures ouvertes ·{" "}
              <strong className="font-medium text-white/75">gratuit et rémunéré en alternance</strong>
            </p>
          </div>
          <div
            className="relative min-h-[520px] min-w-0 flex-1 lg:h-[640px] lg:min-h-[640px] lg:-ml-8 lg:[mask-image:linear-gradient(to_right,transparent_0px,#000_380px)] lg:[-webkit-mask-image:linear-gradient(to_right,transparent_0px,#000_380px)]"
          >
            <EcoleHeroCarousel routes={routes} specialties={specialties} />
          </div>
        </div>
      </section>

      <section className="-mt-8 bg-white px-5 pb-10 sm:px-8 lg:px-10" aria-label="Repères de confiance">
        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-3 rounded-[28px] border border-[#E4E5EC] bg-white p-4 shadow-[0_18px_50px_rgba(7,12,28,0.08)] sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
            <p className="text-sm font-semibold">Qualiopi</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">
              {QUALIOPI_CERTIFICATE_MENTION ?? "Organisme de formation certifié Qualiopi."}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
            <p className="text-sm font-semibold">Titres RNCP</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">
              Titres professionnels du ministère du Travail, inscrits au RNCP · niveaux 5 et 6.
              {ntc ? (
                <>
                  {" "}
                  <a className="underline-offset-2 hover:underline" href={ntc.href} rel="noreferrer" target="_blank">
                    NTC {ntc.code}
                  </a>
                </>
              ) : null}
              {mem ? (
                <>
                  {" "}
                  ·{" "}
                  <a className="underline-offset-2 hover:underline" href={mem.href} rel="noreferrer" target="_blank">
                    MEM {mem.code}
                  </a>
                </>
              ) : null}
              {rpms ? (
                <>
                  {" "}
                  ·{" "}
                  <a className="underline-offset-2 hover:underline" href={rpms.href} rel="noreferrer" target="_blank">
                    RPMS {rpms.code}
                  </a>
                </>
              ) : null}
              {sama ? (
                <>
                  {" "}
                  ·{" "}
                  <a className="underline-offset-2 hover:underline" href={sama.href} rel="noreferrer" target="_blank">
                    SAMA {sama.code}
                  </a>
                </>
              ) : null}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
            <p className="text-sm font-semibold">Caen · Le Havre</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">2 campus en Normandie</p>
          </div>
          <div className="rounded-2xl bg-[#F5F5F8] px-4 py-4">
            <p className="text-sm font-semibold">0 € pour vous</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5C6378]">
              Formation financée, salaire chaque mois.{" "}
              <Link href={routes.financerMaFormation} className="font-medium text-[#0B0F1E] underline-offset-2 hover:underline">
                Financer ma formation
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section id="specialites" className="scroll-mt-24 bg-white px-5 pb-20 pt-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">
            {new Set(specialties.flatMap((item) => item.univers)).size} univers · {specialties.length}{" "}
            spécialités
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-[#0B0F1E] sm:text-5xl">
            Choisissez votre univers.
          </h2>
          <div className="mt-10">
            <EcoleUniverseBento routes={routes} specialties={specialties} activeUniverse={universeFilter} />
          </div>
          {filtered.length ? (
            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((item) => (
                <Link
                  key={item.id}
                  href={routes[item.hrefKey]}
                  className="rounded-[22px] border border-[#E4E5EC] bg-[#F5F5F8] p-5 hover:border-[#6E5BFF]/40"
                >
                  <p className="text-[11px] font-medium text-[#5C6378]">
                    {item.levelLabel} · {item.titleCode}
                  </p>
                  <p className="mt-2 text-lg font-semibold">{item.name}</p>
                  <p className="mt-1 text-sm text-[#5C6378]">{item.accroche}</p>
                </Link>
              ))}
            </div>
          ) : null}
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-[#5C6378]">Les niveaux</p>
            <Link
              href={routes.ecoleNtcAiBusiness}
              className="inline-flex min-h-11 items-center rounded-full bg-[#0B0F1E] px-4 text-sm font-medium text-white"
            >
              Bac+2 en 1 an · NTC · MEM · RPMS
            </Link>
            <Link
              href={routes.ecoleRemAiManagement}
              className="inline-flex min-h-11 items-center rounded-full bg-[#0B0F1E] px-4 text-sm font-medium text-white"
            >
              Bac+3 en 1 an · REM · RDC
            </Link>
            <Link
              href={routes.alternativeBts}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#6E5BFF]"
            >
              Vous cherchiez un BTS ? →
            </Link>
          </div>
        </div>
      </section>

      <EcoleOpenBadges routes={routes} />

      <HubOutcomeCards
        heading="Ce que vous avez en sortant."
        cards={[
          {
            n: "01",
            title: "Un titre reconnu par l’État",
            body: "Niveau 5 ou 6, inscrit au RNCP. Vous pouvez travailler ou continuer.",
            gradient: "linear-gradient(165deg,#12305C 0%,#071428 100%)",
            footer: (
              <>
                {rncpLinks.length ? (
                  <div className="flex flex-wrap gap-2">
                    {rncpLinks.map((item) => (
                      <HubOutcomeLink key={item.code} href={item.href}>
                        {item.code} →
                      </HubOutcomeLink>
                    ))}
                  </div>
                ) : null}
                <p className="mt-4 text-xs text-white/50">Voir les fiches France Compétences</p>
              </>
            ),
          },
          {
            n: "02",
            title: "Un an d’expérience, payée",
            body: "Un vrai poste, un tuteur, des missions. Vous apprenez en travaillant.",
            gradient: "linear-gradient(165deg,#145C3A 0%,#072418 100%)",
            footer: (
              <p className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-sm font-medium">
                0 € de frais · un salaire chaque mois
              </p>
            ),
          },
          {
            n: "03",
            title: "Un accompagnement jusqu’au bout",
            body: "Tuteur en entreprise, référent à l’école, référent handicap, Byound Care.",
            gradient: "linear-gradient(165deg,#4A1868 0%,#1A0828 100%)",
            footer: (
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-sm">Tuteur</span>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-sm">Référent</span>
                <Link href="/care" className="rounded-full bg-white/10 px-3 py-1.5 text-sm hover:bg-white/15">
                  Byound Care
                </Link>
              </div>
            ),
          },
        ]}
      />

      {testimonials.length ? <EcoleTestimonials items={testimonials} /> : null}

      <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight">4 étapes, sans concours</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#5C6378]">
              Pas de concours académique. Une sélection, oui : on vérifie que le métier vous
              correspond, et que vous irez jusqu’au bout.
            </p>
            <ol className="mt-10 space-y-5">
              {STEPS.map((step) => (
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C6378]">Pour les parents</p>
            <h2 className="mt-2 text-2xl font-semibold">Les questions que vous vous posez</h2>
            <div className="mt-6 space-y-5">
              {SCHOOL_PARENTS_FAQ.map((item) => (
                <div key={item.question}>
                  <h3 className="text-sm font-semibold">{item.question}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C6378]">{item.answer}</p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <EdgePremiumButton href={routes.contact} variant="primary" shape="pill">
                Prendre rendez-vous avec l’équipe
              </EdgePremiumButton>
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-[#070C1C] px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 rounded-[32px] bg-gradient-to-r from-[#6E5BFF] to-[#8B6CFF] px-8 py-12 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Votre rentrée commence par une candidature.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              10 minutes en ligne. On vous répond vite, et on vous aide pour la suite.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <EdgePremiumButton href={routes.ecoleCandidater} variant="white" shape="pill">
              Candidater
            </EdgePremiumButton>
            <AlternativeBtsBrochureForm
              specialization="ai_business"
              sourceDetail="ecole"
              accent="#FFFFFF"
              pickSpecialization
              triggerClassName="inline-flex min-h-12 items-center justify-center rounded-full border border-white/35 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
