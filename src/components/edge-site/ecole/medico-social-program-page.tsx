import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  GraduationCap,
  LayoutGrid,
} from "lucide-react";

import { ProgramContributorsSection } from "@/components/edge-site/cfa/program-contributors-section";
import { ProgramFactsCard } from "@/components/edge-site/cfa/program-facts-card";
import { AlternantsRecruitingSection } from "@/components/offres/public-offer";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import type { ByoundProgramFacts } from "@/lib/byound-school/program-facts";
import type { MedicoSocialProgram } from "@/lib/ecole/medico-social-programs";
import { SCHOOL_COVER_FALLBACKS, SCHOOL_CFA_KEY } from "@/lib/ecole/school-specialties";
import type { ProgramContributor } from "@/lib/expert/program-contributors";

function SectionEyebrow({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: color ?? "#5146e5" }}>
      {children}
    </p>
  );
}

export function MedicoSocialProgramPage({
  program,
  facts,
  contributors,
}: {
  program: MedicoSocialProgram;
  facts: ByoundProgramFacts;
  contributors: ProgramContributor[];
}) {
  const applyHref = `/ecole/candidater?track=${program.track}&specialization=${program.specialization}`;
  const specialtyId =
    Object.entries(SCHOOL_CFA_KEY).find(([, value]) => value === program.specialization)?.[0] ?? "";
  const hero = facts.heroImageUrl || SCHOOL_COVER_FALLBACKS[specialtyId] || "";

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <section className="relative isolate min-h-[92svh] overflow-hidden bg-[#070b1f] text-white">
        {hero ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${hero}")` }}
            aria-hidden
          />
        ) : null}
        <div
          className="absolute inset-0 bg-[linear-gradient(90deg,#070b1f_0%,rgba(7,11,31,.82)_22%,rgba(7,11,31,.55)_42%,rgba(7,11,31,.28)_62%,rgba(7,11,31,.1)_78%,transparent_100%)]"
          aria-hidden
        />
        <div className="relative mx-auto flex min-h-[92svh] max-w-7xl items-end px-5 pb-16 pt-32 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/55">
              Byound School · Alternance · Caen · Rentrée septembre 2027
            </p>
            <h1 className="mt-7 text-[clamp(3rem,6.5vw,6.2rem)] font-semibold leading-[0.88] tracking-[-0.065em]">
              {program.heroTitle}
            </h1>
            <p className="mt-4 text-[clamp(1.15rem,2vw,1.65rem)] font-medium tracking-[-0.03em] text-white/90">
              {program.titlePrepared}
            </p>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: program.accent }}>
              {program.levelLine}
            </p>
            <p className="mt-8 text-[clamp(1.25rem,2.4vw,2rem)] font-medium tracking-[-0.03em]">
              {program.punchline[0]}
              <br />
              {program.punchline[1]}
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">{program.intro}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {program.chips.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium backdrop-blur"
                >
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={applyHref}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#070b1f] transition hover:bg-white/90"
              >
                Candidater
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#programme"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] px-7 text-sm font-semibold transition hover:bg-white/[0.1]"
              >
                Découvrir le programme
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ProgramFactsCard facts={facts} />

      <nav className="sticky top-16 z-30 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl gap-7 overflow-x-auto px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-black/45 sm:px-8 lg:px-10">
          <a className="whitespace-nowrap transition hover:text-black" href="#programme">
            Programme
          </a>
          <a className="whitespace-nowrap transition hover:text-black" href="#specialisation">
            Spécialisation
          </a>
          <a className="whitespace-nowrap transition hover:text-black" href="#certification">
            Certification
          </a>
          <a className="whitespace-nowrap transition hover:text-black" href="#admission">
            Admission
          </a>
        </div>
      </nav>

      <section className="bg-[#f7f7f5] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <SectionEyebrow>Le modèle Byound</SectionEyebrow>
              <h2 className="mt-4 max-w-4xl text-[clamp(2.5rem,5vw,4.8rem)] font-semibold leading-[0.96] tracking-[-0.055em] text-[#070b1f]">
                Un titre. Une spécialisation. <span className="text-black/30">Des preuves.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-black/50">
              1 titre professionnel + une spécialisation validée par des Open Badges.
            </p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              { number: "01", icon: GraduationCap, title: program.modelLevelTitle, text: program.modelLevelText },
              { number: "02", icon: LayoutGrid, title: program.modelSpecTitle, text: program.modelSpecText },
              {
                number: "03",
                icon: BadgeCheck,
                title: "Des preuves vérifiables",
                text: "Des Open Badges adossés à des critères précis et partageables.",
              },
            ].map((item, index) => (
              <article
                key={item.number}
                className={
                  index === 2
                    ? "rounded-[28px] p-7 text-white sm:p-8"
                    : "rounded-[28px] border border-black/[0.06] bg-white p-7 text-[#070b1f] sm:p-8"
                }
                style={index === 2 ? { background: program.accent } : undefined}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold opacity-50">{item.number}</span>
                  <item.icon className="h-5 w-5 opacity-70" strokeWidth={1.6} />
                </div>
                <h3 className="mt-12 text-xl font-semibold tracking-[-0.025em]">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-65">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="specialisation" className="relative overflow-hidden bg-[#070b1f] py-20 text-white sm:py-28">
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-8 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: program.accent }}>
                Spécialisation Byound
              </p>
              <h2 className="mt-5 text-[clamp(2.3rem,4.5vw,4.4rem)] font-semibold leading-[0.94] tracking-[-0.055em]">
                {program.specHeading[0]}
                <br />
                {program.specHeading[1]}
              </h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-white/55">{program.specLead}</p>
            </div>
            <div className="text-base leading-relaxed text-white/60">
              <p>{program.specBody[0]}</p>
              <p className="mt-4">{program.specBody[1]}</p>
            </div>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {program.badges.map((badge) => (
              <article
                key={badge.code}
                className="rounded-[24px] border border-white/10 bg-white/[0.05] p-5 backdrop-blur"
              >
                <div className="relative mx-auto aspect-square w-full max-w-[120px]">
                  <Image
                    src={badge.image}
                    alt={`Open Badge Byound ${badge.title}`}
                    fill
                    sizes="120px"
                    className="object-contain drop-shadow-[0_18px_35px_rgba(0,0,0,0.35)]"
                  />
                </div>
                <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: program.accent }}>
                  Open Badge · {badge.code}
                </p>
                <h3 className="mt-2 text-base font-semibold">{badge.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/50">{badge.description}</p>
                <p className="mt-3 text-[11px] leading-relaxed text-white/35">{badge.skills}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ProgramContributorsSection people={contributors} />

      <section id="programme" className="scroll-mt-28 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <SectionEyebrow>Le programme</SectionEyebrow>
          <h2 className="mt-4 text-[clamp(2.4rem,4vw,4rem)] font-semibold tracking-[-0.05em] text-[#070b1f]">
            Les fondamentaux du métier.
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {program.fundamentals.map((block) => (
              <article key={block.number} className="rounded-[24px] bg-[#f2f3fb] p-6">
                <p className="text-xs font-semibold" style={{ color: program.accent }}>
                  {block.number}
                </p>
                <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-[#070b1f]">{block.title}</h3>
                <ul className="mt-5 space-y-2">
                  {block.items.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-snug text-black/55">
                      <span className="mt-2 h-px w-3 shrink-0 bg-black/30" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="certification" className="scroll-mt-28 bg-[#f7f7f5] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <SectionEyebrow>{program.referentielEyebrow}</SectionEyebrow>
          <h2 className="mt-4 text-[clamp(2.4rem,4vw,4rem)] font-semibold tracking-[-0.05em] text-[#070b1f]">
            Compétences certifiées.
          </h2>
          <p className="mt-4 max-w-2xl text-sm text-black/50">{program.ccpsNote}</p>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {program.ccps.map((ccp) => (
              <article key={ccp.code} className="rounded-[28px] border border-black/[0.07] bg-white p-7 sm:p-8">
                <span
                  className="rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white"
                  style={{ background: program.accent }}
                >
                  {ccp.code}
                </span>
                <h3 className="mt-6 text-lg font-semibold tracking-[-0.025em] text-[#070b1f]">{ccp.title}</h3>
                <ul className="mt-6 space-y-3">
                  {ccp.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-black/55">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: program.accent }} />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="mt-8 text-sm text-black/50">{program.practiceLine}</p>
        </div>
      </section>

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <SectionEyebrow>{program.projectEyebrow}</SectionEyebrow>
            <h2 className="mt-4 text-[clamp(2.3rem,4vw,3.8rem)] font-semibold leading-[1] tracking-[-0.05em] text-[#070b1f]">
              {program.projectHeading}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-black/55">{program.projectBody}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {program.projectSteps.map((step, index) => (
                <span
                  key={step}
                  className="rounded-full border border-black/10 bg-[#f7f7f5] px-4 py-2 text-sm font-semibold text-[#070b1f]"
                >
                  {String(index + 1).padStart(2, "0")} · {step}
                </span>
              ))}
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {program.practiceBoxes.map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-black/[0.07] px-5 py-4 text-sm font-semibold text-[#070b1f]"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div>
            <SectionEyebrow>Débouchés</SectionEyebrow>
            <h2 className="mt-4 text-[clamp(2.3rem,4vw,3.8rem)] font-semibold leading-[1] tracking-[-0.05em] text-[#070b1f]">
              {program.jobsHeading}
            </h2>
            <div className="mt-8 flex flex-wrap gap-2">
              {program.jobs.map((job) => (
                <span
                  key={job}
                  className="rounded-full border border-black/10 bg-[#f7f7f5] px-4 py-2.5 text-sm text-black/65"
                >
                  {job}
                </span>
              ))}
            </div>
            <p className="mt-7 text-sm leading-relaxed text-black/50">{program.jobsWhere}</p>
            <p className="mt-3 text-sm leading-relaxed text-black/50">{program.jobsAfter}</p>
          </div>
        </div>
      </section>

      <section id="admission" className="scroll-mt-28 bg-[#070b1f] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-[1fr_.8fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: program.accent }}>
                Rentrée septembre 2027
              </p>
              <h2 className="mt-5 text-[clamp(2.6rem,4.8vw,5rem)] font-semibold leading-[0.94] tracking-[-0.055em]">
                {program.admissionHeading}
              </h2>
              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  ["Niveau d’entrée", program.entryLevel],
                  ["Prérequis", program.prerequisites],
                  ["Admission", program.admission],
                ].map(([label, value]) => (
                  <div key={label} className="border-t border-white/15 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">{label}</p>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-8 max-w-xl text-sm leading-relaxed text-white/45">{program.accessLine}</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">{program.priceLine}</p>
            </div>
            <div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-7 backdrop-blur sm:p-9">
              <BriefcaseBusiness className="h-7 w-7" style={{ color: program.accent }} strokeWidth={1.5} />
              <h3 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">{program.applyLabel}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/50">
                Déposez votre dossier en ligne. L’équipe Byound School vous recontacte pour la suite.
              </p>
              <a
                href={applyHref}
                className="mt-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#070b1f] transition hover:bg-white/90"
              >
                Démarrer ma candidature
                <ArrowRight className="h-4 w-4" />
              </a>
              <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-white/35">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Formation accessible aux personnes en situation de handicap. Référente : Jessica Contentin ·
                jessica.contentin@byound.fr
              </p>
            </div>
          </div>
        </div>
      </section>
      <AlternantsRecruitingSection cursus={program.heroTitle} />
    </EdgePremiumShell>
  );
}
