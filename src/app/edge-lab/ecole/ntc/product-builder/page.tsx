import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  GraduationCap,
  Layers,
} from "lucide-react";

import { NtcEvaluationSection } from "@/components/edge-site/cfa/ntc-evaluation-section";
import { ProgramContributorsSection } from "@/components/edge-site/cfa/program-contributors-section";
import { ProgramFactsCard } from "@/components/edge-site/cfa/program-facts-card";
import { BtsSeekerBanner } from "@/components/edge-site/ecole/bts-seeker-banner";
import { AlternantsRecruitingSection } from "@/components/offres/public-offer";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { getByoundProgramFacts } from "@/lib/byound-school/program-facts-server";
import { getProgramContributors } from "@/lib/expert/program-contributors";
import { QUALIOPI_ACCESSIBILITY_CONTACT_LINE } from "@/lib/qualiopi/public-copy";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole/ntc/product-builder");
}

const ACCENT = "#7B2FFF";
const HERO =
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1800&q=80";
const BADGE_BASE =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Product%20Building";
const PRODUCT_BUILDER_BADGE = `${BADGE_BASE}/Badge%2005-Product-Builder.png`;

const phases = [
  {
    number: "01",
    months: "Mois 1 à 3",
    title: "Comprendre un marché et un client",
    socle: "BC01 · veille commerciale, plan d’actions commerciales, prospection d’un secteur",
    spec: "Design thinking — comprendre et définir : entretiens de découverte, personas, cartographie des problèmes clients, proposition de valeur",
    badge: "Badge 1 · Discovery client",
  },
  {
    number: "02",
    months: "Mois 4 à 6",
    title: "Prototyper pour vendre",
    socle: "BC02 · concevoir une proposition technique et commerciale, représenter l’entreprise",
    spec: "Design thinking — imaginer, prototyper, tester : maquettes, landing pages, démos no-code, assistants IA, tests utilisateurs",
    badge: "Badge 2 · Prototypage no-code & IA",
  },
  {
    number: "03",
    months: "Mois 7 à 9",
    title: "Défendre et valoriser le produit",
    socle: "BC02 · négocier une solution technique et commerciale, optimiser la relation client",
    spec: "Pitch deck, modèle économique et prix, indicateurs clés d’un SaaS, prise de parole devant un jury ou des investisseurs",
    badge: "Badge 3 · Pitcher et défendre un produit",
  },
  {
    number: "04",
    months: "Mois 10 à 12",
    title: "Faire grandir le produit",
    socle: "BC01 · analyser ses performances, actions correctives · BC02 · bilan et compte rendu · préparation des épreuves",
    spec: "Acquisition, activation, fidélisation, automatisation de l’onboarding, feuille de route, déploiement d’un outil à d’autres équipes",
    badge: "Badge 4 · Scaler un SaaS ou un outil métier",
  },
] as const;

const badges = [
  {
    code: "01",
    title: "Discovery client",
    description:
      "Mener un entretien de découverte sans orienter la réponse, formuler un problème client, construire une proposition de valeur.",
    proof: "8 à 10 entretiens + synthèse des problèmes + proposition de valeur sur une page",
    image: `${BADGE_BASE}/Badge%2001-Discovery-client.png`,
  },
  {
    code: "02",
    title: "Prototypage no-code & IA",
    description:
      "Transformer un besoin en maquette, construire une landing page et une démo cliquable, utiliser l’IA pour produire et tester vite.",
    proof: "Un prototype fonctionnel présenté à de vrais prospects, avec leurs retours",
    image: `${BADGE_BASE}/Badge%2002-Prototypage-no-code-IA.png`,
  },
  {
    code: "03",
    title: "Pitcher et défendre un produit",
    description:
      "Raconter un produit : problème, solution, marché, modèle économique, premiers résultats. Présenter les indicateurs clés d’un SaaS.",
    proof: "Pitch deck de 10 slides + un modèle économique simple",
    image: `${BADGE_BASE}/Badge%2003-Pitch-produit.png`,
  },
  {
    code: "04",
    title: "Scaler un SaaS ou un outil métier",
    description:
      "Suivre l’acquisition, l’activation et la fidélisation, automatiser l’onboarding, construire une feuille de route.",
    proof: "Plan de passage à l’échelle : tableau de bord, feuille de route, plan de déploiement",
    image: `${BADGE_BASE}/Badge%2004-Scaling-SaaS-outils-metier.png`,
  },
] as const;

const jobsDirect = [
  "Business developer SaaS",
  "Sales development representative (SDR)",
  "Commercial solutions digitales",
  "Customer success associate",
  "Chargé d’affaires tech junior",
] as const;

const jobsLater = [
  "Account executive",
  "Sales engineer",
  "Solution consultant",
  "Product owner junior",
  "Responsable du développement commercial (Bac+3)",
] as const;

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: ACCENT }}>
      {children}
    </p>
  );
}

export default async function NtcProductBuilderPage() {
  const [facts, contributors] = await Promise.all([
    getByoundProgramFacts("product_builder"),
    getProgramContributors("Product Builder"),
  ]);
  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <section className="relative isolate min-h-[92svh] overflow-hidden bg-[#070b1f] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${facts.heroImageUrl || HERO}")` }}
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(90deg,#070b1f_0%,rgba(7,11,31,.82)_22%,rgba(7,11,31,.55)_42%,rgba(7,11,31,.28)_62%,rgba(7,11,31,.1)_78%,transparent_100%)]"
          aria-hidden
        />

        <div className="relative mx-auto flex min-h-[92svh] max-w-7xl items-end px-5 pb-16 pt-32 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/55">
              Byound School · Alternance
            </p>
            <h1 className="mt-7 text-[clamp(3.2rem,7vw,6.6rem)] font-semibold leading-[0.84] tracking-[-0.065em]">
              Product Builder
            </h1>
            <p className="mt-4 text-[clamp(1.15rem,2vw,1.65rem)] font-medium tracking-[-0.03em] text-white/90">
              Négociateur technico-commercial
            </p>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: ACCENT }}>
              Niveau Bac+2 · Titre du Ministère du Travail · RNCP39063
            </p>
            <p className="mt-8 text-[clamp(1.25rem,2.4vw,2rem)] font-medium tracking-[-0.03em]">
              Le commercial qui sait construire.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
              Il comprend le problème du client, il prototype la solution avec le no-code et l’IA, il la
              défend devant un jury, puis il la fait grandir.
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              {["Niveau Bac+2", "Alternance", "Caen", "Product Builder"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium backdrop-blur"
                >
                  {item}
                </span>
              ))}
            </div>
            <p className="mt-5 text-sm text-white/55">
              1 titre professionnel + une spécialisation validée par des Open Badges.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/ecole/candidater?track=ntc&specialization=product_builder"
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
      <BtsSeekerBanner bts="BTS NDRC" href="/alternative-bts-ndrc" />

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
                Un titre. Une spécialisation.{" "}
                <span className="text-black/30">Des preuves.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-black/50">
              Le titre NTC n’est pas modifié. La spécialisation s’ajoute au référentiel, elle ne le
              remplace pas. Épreuves officielles inchangées.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              {
                number: "01",
                icon: GraduationCap,
                title: "Une certification de niveau 5",
                text: "Titre professionnel Négociateur technico-commercial, RNCP39063, organisé en deux CCP.",
              },
              {
                number: "02",
                icon: Layers,
                title: "Une spécialisation métier",
                text: "Product building : discovery, prototypage, pitch, passage à l’échelle.",
              },
              {
                number: "03",
                icon: BadgeCheck,
                title: "Des preuves vérifiables",
                text: "4 badges de spécialisation et un badge final Product Builder, associés à des preuves concrètes.",
              },
            ].map((item, index) => (
              <article
                key={item.number}
                className={
                  index === 2
                    ? "rounded-[28px] p-7 text-white sm:p-8"
                    : "rounded-[28px] border border-black/[0.06] bg-white p-7 text-[#070b1f] sm:p-8"
                }
                style={index === 2 ? { background: ACCENT } : undefined}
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
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(123,47,255,.32),transparent_32%),radial-gradient(circle_at_88%_75%,rgba(29,96,255,.18),transparent_38%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-8 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: ACCENT }}>
                Spécialisation Byound
              </p>
              <div className="mt-5 flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
                  <Image
                    src={PRODUCT_BUILDER_BADGE}
                    alt="Badge de spécialisation Byound Product Builder"
                    fill
                    sizes="112px"
                    className="object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.35)]"
                  />
                </div>
                <div>
                  <h2 className="text-[clamp(2.5rem,5vw,5rem)] font-semibold leading-[0.92] tracking-[-0.055em]">
                    Product Builder.
                  </h2>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-white/55">
                    Ici, l’IA sert à construire et tester une solution. Dans AI Business, elle sert à
                    vendre et à travailler.
                  </p>
                </div>
              </div>
            </div>
            <div className="text-base leading-relaxed text-white/60">
              <p>
                Répartition du temps école : 60 à 70 % socle NTC, 30 à 40 % spécialisation Product
                Builder. Journée type en centre : une demi-journée de socle commun NTC, une
                demi-journée de spécialisation.
              </p>
              <p className="mt-4">
                Les deux premières phases suivent la démarche design thinking. L’alternant avance sur
                un projet fil rouge mené avec son entreprise.
              </p>
            </div>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {badges.map((badge) => (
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
                <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: ACCENT }}>
                  Open Badge · {badge.code}
                </p>
                <h3 className="mt-2 text-base font-semibold">{badge.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/50">{badge.description}</p>
                <p className="mt-4 text-xs leading-relaxed text-white/35">Preuve : {badge.proof}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 text-sm text-white/45">
            Badge final · Product Builder : délivré quand les 4 badges sont obtenus et le projet fil
            rouge soutenu (soutenance finale de 20 min).
          </p>
        </div>
      </section>

      <ProgramContributorsSection people={contributors} />

      <section id="programme" className="scroll-mt-28 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <SectionEyebrow>Le programme</SectionEyebrow>
          <h2 className="mt-4 text-[clamp(2.4rem,4vw,4rem)] font-semibold tracking-[-0.05em] text-[#070b1f]">
            Un fil rouge, quatre phases.
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {phases.map((phase) => (
              <article key={phase.number} className="rounded-[24px] bg-[#f2f3fb] p-6">
                <p className="text-xs font-semibold" style={{ color: ACCENT }}>
                  {phase.number} · {phase.months}
                </p>
                <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-[#070b1f]">
                  {phase.title}
                </h3>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/40">
                  Socle NTC
                </p>
                <p className="mt-1 text-sm leading-relaxed text-black/55">{phase.socle}</p>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/40">
                  Spécialisation
                </p>
                <p className="mt-1 text-sm leading-relaxed text-black/55">{phase.spec}</p>
                <p className="mt-4 text-sm font-semibold text-[#070b1f]">{phase.badge}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="certification" className="scroll-mt-28 bg-[#f7f7f5] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <SectionEyebrow>Référentiel NTC</SectionEyebrow>
          <h2 className="mt-4 text-[clamp(2.4rem,4vw,4rem)] font-semibold tracking-[-0.05em] text-[#070b1f]">
            Compétences certifiées.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-black/50">
            Les 9 compétences du NTC restent toutes travaillées et évaluées. Product Builder les
            enrichit, sans en retirer aucune.
          </p>

          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            {[
              {
                code: "CCP 01",
                title: "Élaborer une stratégie de prospection et la mettre en œuvre",
                items: [
                  "Assurer une veille commerciale — enrichie d’une veille produit et concurrence",
                  "Concevoir et organiser un plan d’actions commerciales — segmentation par problème client",
                  "Prospecter un secteur défini — séquences outillées et messages personnalisés avec l’IA",
                  "Analyser ses performances et élaborer des actions correctives — lecture d’un funnel",
                ],
              },
              {
                code: "CCP 02",
                title: "Négocier une solution technique et commerciale et consolider l’expérience client",
                items: [
                  "Représenter l’entreprise et valoriser son image",
                  "Concevoir une proposition technique et commerciale — appuyée par un prototype ou une démo",
                  "Négocier une solution technique et commerciale — démo produit et argumentation sur la valeur",
                  "Réaliser le bilan, ajuster son activité et optimiser la relation client — onboarding et adoption",
                ],
              },
            ].map((ccp) => (
              <article
                key={ccp.code}
                className="rounded-[28px] border border-black/[0.07] bg-white p-7 sm:p-9"
              >
                <span
                  className="rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white"
                  style={{ background: ACCENT }}
                >
                  {ccp.code}
                </span>
                <h3 className="mt-6 max-w-xl text-xl font-semibold tracking-[-0.025em] text-[#070b1f]">
                  {ccp.title}
                </h3>
                <ul className="mt-6 space-y-3">
                  {ccp.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-black/55">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: ACCENT }} />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <NtcEvaluationSection />
        </div>
      </section>

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <SectionEyebrow>Apprendre en faisant</SectionEyebrow>
            <h2 className="mt-4 text-[clamp(2.3rem,4vw,3.8rem)] font-semibold leading-[1] tracking-[-0.05em] text-[#070b1f]">
              Learn. Build. Prove.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-black/55">
              Avec son entreprise d’accueil, l’alternant identifie un problème client, prototype une
              solution, la teste auprès d’utilisateurs, la défend en pitch, puis prépare son passage
              à l’échelle.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {["Discovery", "No-code & IA", "Pitch", "Scale"].map((item) => (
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
              Les métiers visés.
            </h2>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-black/35">
              Directement
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {jobsDirect.map((job) => (
                <span
                  key={job}
                  className="rounded-full border border-black/10 bg-[#f7f7f5] px-4 py-2.5 text-sm text-black/65"
                >
                  {job}
                </span>
              ))}
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-black/35">
              Avec expérience ou poursuite d’études
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {jobsLater.map((job) => (
                <span
                  key={job}
                  className="rounded-full border border-black/10 bg-[#f7f7f5] px-4 py-2.5 text-sm text-black/65"
                >
                  {job}
                </span>
              ))}
            </div>
            <p className="mt-7 text-sm leading-relaxed text-black/50">
              Et après ? Poursuite d’études possible vers un Bac+3, notamment en développement
              commercial.
            </p>
          </div>
        </div>
      </section>

      <section id="admission" className="scroll-mt-28 bg-[#070b1f] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-[1fr_.8fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: ACCENT }}>
                Rentrée septembre 2027
              </p>
              <h2 className="mt-5 text-[clamp(2.8rem,5vw,5.5rem)] font-semibold leading-[0.92] tracking-[-0.055em]">
                Prêt à vendre ce que vous savez construire ?
              </h2>
              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  ["Niveau d’entrée", "Niveau 4 — Bac ou équivalent"],
                  [
                    "Prérequis",
                    "Diplôme ou titre de niveau 4. Maîtriser l’expression écrite et orale en français et disposer des compétences numériques de base.",
                  ],
                  ["Admission", "Dossier · Entretien individuel · Positionnement"],
                  ["Campus", "Caen · Septembre 2027"],
                  ["Modalité", "Présentiel ou hybride"],
                  ["Contact", "contact@byound.fr"],
                ].map(([label, value]) => (
                  <div key={label} className="border-t border-white/15 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                      {label}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-8 text-sm leading-relaxed text-white/45">
                Formation accessible aux personnes en situation de handicap selon les besoins et
                adaptations nécessaires. {QUALIOPI_ACCESSIBILITY_CONTACT_LINE}
              </p>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-7 backdrop-blur sm:p-9">
              <BriefcaseBusiness className="h-7 w-7" style={{ color: ACCENT }} strokeWidth={1.5} />
              <h3 className="mt-8 text-2xl font-semibold tracking-[-0.03em]">
                Candidater à Product Builder
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/50">
                Échangez avec l’équipe Byound School pour préparer votre admission.
              </p>
              <a
                href="/ecole/candidater?track=ntc&specialization=product_builder"
                className="mt-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#070b1f] transition hover:bg-white/90"
              >
                Démarrer ma candidature
                <ArrowRight className="h-4 w-4" />
              </a>
              <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-white/35">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                SAS Byound Business · SIRET 132 708 058 00015 · 134 rue Élise Deroche, 14760
                Bretteville-sur-Odon.
              </p>
            </div>
          </div>
        </div>
      </section>
      <AlternantsRecruitingSection cursus="Product Builder" />
    </EdgePremiumShell>
  );
}
