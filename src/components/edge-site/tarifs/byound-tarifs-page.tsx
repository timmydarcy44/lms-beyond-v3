"use client";

import { Inter } from "next/font/google";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  RECRUITMENT_PLANS,
  buildQuote,
  demoHrefWithQuote,
  formatEurHt,
  formatPercentFr,
  rhBandFor,
  type Commitment,
  type RecruitmentPlan,
} from "@/lib/edge-site/pricing";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

type Props = {
  demoHref: string;
  catalogHref: string;
};

const FAQ = [
  {
    q: "Puis-je souscrire un seul module ?",
    a: "Oui. RH, Learning et Recruitment s'utilisent séparément ou ensemble. Vous pouvez ajouter un module à tout moment.",
  },
  {
    q: "Quelle différence entre engagement annuel et sans engagement ?",
    a: "Les tarifs affichés correspondent à un engagement de 12 mois, payable mensuellement ou annuellement. Sans engagement, les tarifs sont majorés de 20 % et facturés chaque mois.",
  },
  {
    q: "Comment est calculé le prix de Learning ?",
    a: "Le prix par apprenant dépend du nombre total d'apprenants : 8 € jusqu'à 99, puis 7,50 €, 7 €, 6,50 € et 6 € à partir de 1 000. Le même prix s'applique à tous vos apprenants. Si le palier supérieur vous revient moins cher, le configurateur vous le recommande : les licences en plus restent disponibles pour de futurs apprenants. Au-delà de 2 500 apprenants, nous établissons un devis.",
  },
  {
    q: "L'intelligence artificielle est-elle illimitée ?",
    a: "Chaque abonnement Learning comprend une enveloppe d'usage de Byound AI, mutualisée à l'échelle de votre entreprise : vos utilisateurs les plus actifs profitent de la capacité non utilisée par les autres. Les volumes sont précisés dans nos conditions d'utilisation.",
  },
  {
    q: "Puis-je intégrer mes propres vidéos et jeux pédagogiques ?",
    a: "Oui, l'intégration de vos vidéos et de jeux compatibles est incluse dans Learning. Si vous souhaitez que nous les produisions pour vous, Byound Studio les conçoit sur mesure.",
  },
  {
    q: "Les formations Byound sont-elles incluses ?",
    a: "Non. Les formations animées par Byound sont des prestations de l'organisme de formation, proposées sur devis, indépendamment des abonnements.",
  },
] as const;

const COMPARISON: Array<{ label: string; rh: string; learning: string; recruitment: string }> = [
  { label: "Cartographie des compétences", rh: "Oui", learning: "—", recruitment: "—" },
  {
    label: "Évaluations collaborateurs (comportemental, IDMC, soft skills)",
    rh: "Oui",
    learning: "—",
    recruitment: "—",
  },
  { label: "Analytics RH", rh: "Oui", learning: "—", recruitment: "—" },
  { label: "Open Badges et Skills Wallet", rh: "Oui", learning: "—", recruitment: "—" },
  { label: "LMS : création, import, parcours, quiz", rh: "—", learning: "Oui", recruitment: "—" },
  {
    label: "Byound AI : reformulation, schémas, audio, traduction",
    rh: "—",
    learning: "Enveloppe mutualisée",
    recruitment: "—",
  },
  { label: "Gamification et Learning Analytics", rh: "—", learning: "Oui", recruitment: "—" },
  { label: "ATS intégré et pipeline d'offres", rh: "—", learning: "—", recruitment: "Oui" },
  { label: "Matching par compétences et vivier de talents", rh: "—", learning: "—", recruitment: "Oui" },
  { label: "Évaluations candidats", rh: "—", learning: "—", recruitment: "20 à 150 / mois" },
];

function Switch({
  pressed,
  onToggle,
  label,
}: {
  pressed: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-11 w-[52px] shrink-0 items-center rounded-full border transition",
        pressed ? "border-[#1E40AF] bg-[#1E40AF]" : "border-[#E3E8F2] bg-[#E3E8F2]",
      )}
    >
      <span
        className={cn(
          "inline-block h-9 w-9 rounded-full bg-white transition-transform",
          pressed ? "translate-x-[18px]" : "translate-x-[2px]",
        )}
      />
    </button>
  );
}

export function ByoundTarifsPage({ demoHref, catalogHref }: Props) {
  const [employeesText, setEmployeesText] = useState("120");
  const [rh, setRh] = useState(true);
  const [learningOn, setLearningOn] = useState(true);
  const [learnersText, setLearnersText] = useState("120");
  const [recruitmentOn, setRecruitmentOn] = useState(true);
  const [recruitmentPlanId, setRecruitmentPlanId] = useState<RecruitmentPlan>("pro");
  const [commitment, setCommitment] = useState<Commitment>("annual");

  const employees = useMemo(() => {
    const n = Number.parseInt(employeesText.replace(/\s/g, ""), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }, [employeesText]);

  const learners = useMemo(() => {
    const n = Number.parseInt(learnersText.replace(/\s/g, ""), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }, [learnersText]);

  const input = useMemo(
    () => ({
      employees,
      rh,
      learning: { enabled: learningOn, learners },
      recruitment: { enabled: recruitmentOn, plan: recruitmentPlanId },
      commitment,
    }),
    [commitment, employees, learners, learningOn, recruitmentOn, recruitmentPlanId, rh],
  );

  const quote = useMemo(() => buildQuote(input), [input]);
  const rhBand = rhBandFor(employees);
  const quoteHref = demoHrefWithQuote(`${demoHref}#demo`, input, quote);
  const active = rh || learningOn || recruitmentOn;
  const learning = quote.learning;
  const requestedLearners = Number.parseInt(learnersText.replace(/\s/g, ""), 10);

  return (
    <div className={cn(inter.className, "bg-white text-[#0B1220] antialiased")}>
      <header className="sticky top-0 z-30 border-b border-[#E3E8F2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#top" className="text-[15px] font-extrabold tracking-[-0.03em]">
            BYOUND
          </a>
          <nav className="hidden items-center gap-6 text-sm text-[#4A5468] lg:flex" aria-label="Page tarifs">
            <a href="#solutions" className="hover:text-[#0B1220]">
              Solutions
            </a>
            <a href="#configurateur" className="hover:text-[#0B1220]">
              Configurateur
            </a>
            <a href="#studio" className="hover:text-[#0B1220]">
              Studio
            </a>
            <a href="#enterprise" className="hover:text-[#0B1220]">
              Enterprise
            </a>
            <a href="#formations" className="hover:text-[#0B1220]">
              Formations
            </a>
          </nav>
          <a
            href={demoHref}
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
          >
            Réserver une démo
          </a>
        </div>
      </header>

      <main id="top">
        <section className="px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-[1200px] text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">TARIFS</p>
            <h1 className="mt-4 text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
              Votre potentiel.
              <br />
              Votre plateforme.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-[#4A5468]">
              Choisissez les solutions dont vous avez besoin. Faites-les évoluer avec votre entreprise.
            </p>
          </div>
        </section>

        <section id="solutions" className="bg-[#F4F7FC] px-5 py-24 sm:px-8">
          <div className="mx-auto grid max-w-[1200px] gap-6 lg:grid-cols-3">
            {[
              {
                name: "RH",
                title: "Pilotez les compétences.",
                price: "À partir de 69 € HT / mois",
                items: ["Cartographie des compétences", "Évaluations collaborateurs", "Analytics RH", "Open Badges"],
              },
              {
                name: "Learning",
                title: "Transformez l'apprentissage.",
                price: "Tarif standard 8 € HT / apprenant / mois",
                items: ["LMS intelligent", "Byound AI", "Gamification", "Learning Analytics"],
              },
              {
                name: "Recruitment",
                title: "Recrutez au-delà du CV.",
                price: "À partir de 149 € HT / mois",
                items: ["ATS intégré", "Matching par compétences", "Évaluation des candidats", "Vivier de talents"],
              },
            ].map((card) => (
              <article key={card.name} className="rounded-[28px] border border-[#E3E8F2] bg-white p-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5B6478]">{card.name}</p>
                <h2 className="mt-3 text-2xl font-extrabold tracking-[-0.02em]">{card.title}</h2>
                <p className="mt-3 text-sm font-semibold text-[#1E40AF]">{card.price}</p>
                <ul className="mt-6 space-y-2 text-sm text-[#4A5468]">
                  {card.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-[1200px] text-center text-sm text-[#5B6478]">
            Tarifs HT avec engagement annuel. Remises selon le volume de licences.
          </p>
        </section>

        <section id="configurateur" className="px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="text-center text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-[-0.03em]">
              Construisez votre Byound.
            </h2>
            <p className="mt-3 text-center text-lg text-[#4A5468]">Une plateforme qui évolue avec votre entreprise.</p>

            <label className="mt-12 block text-sm font-semibold" htmlFor="employees-count">
              Combien de collaborateurs compte votre entreprise ?
            </label>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
              <input
                id="employees-range"
                type="range"
                min={1}
                max={1000}
                value={Math.min(1000, employees)}
                onChange={(event) => setEmployeesText(event.target.value)}
                className="h-11 w-full accent-[#1E40AF]"
                aria-label="Nombre de collaborateurs"
              />
              <input
                id="employees-count"
                type="number"
                min={1}
                inputMode="numeric"
                value={employeesText}
                onChange={(event) => setEmployeesText(event.target.value)}
                className="h-11 w-full rounded-2xl border border-[#E3E8F2] px-4 sm:w-32"
              />
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              <article className="rounded-[28px] border border-[#E3E8F2] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold tracking-[-0.02em]">Byound RH</h3>
                    <p className="mt-1 text-sm text-[#5B6478]">Pilotage des compétences · {rhBand.label}</p>
                  </div>
                  <Switch pressed={rh} onToggle={() => setRh((value) => !value)} label="Activer Byound RH" />
                </div>
                <p className="mt-6 text-2xl font-extrabold tracking-[-0.02em]">
                  {rhBand.monthlyCents == null
                    ? "Sur devis"
                    : `${formatEurHt(quote.lines.find((line) => line.module === "rh")?.monthlyCents ?? rhBand.monthlyCents)}`}
                </p>
                <p className="mt-1 text-sm text-[#5B6478]">HT / mois</p>
              </article>

              <article className="rounded-[28px] border border-[#E3E8F2] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold tracking-[-0.02em]">Byound Learning</h3>
                    <p className="mt-1 text-sm text-[#5B6478]">Formation et intelligence artificielle</p>
                  </div>
                  <Switch
                    pressed={learningOn}
                    onToggle={() => setLearningOn((value) => !value)}
                    label="Activer Byound Learning"
                  />
                </div>
                <label className="mt-5 block text-sm font-medium" htmlFor="learners-count">
                  Nombre d&apos;apprenants
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    id="learners-count"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={learnersText}
                    onChange={(event) => setLearnersText(event.target.value)}
                    className="h-11 min-w-[7rem] flex-1 rounded-2xl border border-[#E3E8F2] px-4"
                  />
                  <button
                    type="button"
                    className="inline-flex h-11 items-center rounded-full border border-[#E3E8F2] px-4 text-sm font-semibold"
                    onClick={() => setLearnersText(String(employees))}
                  >
                    Tous les collaborateurs
                  </button>
                </div>
                {learningOn && learning && Number.isFinite(requestedLearners) && requestedLearners >= 2500 ? (
                  <p className="mt-4 text-sm text-[#4A5468]">Au-delà de 2 500 apprenants, parlons-en.</p>
                ) : null}
                {learningOn && learning && learning.unitCents > 0 ? (
                  <>
                    <p className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">{formatEurHt(learning.unitCents)}</p>
                    <p className="text-sm text-[#5B6478]">HT / apprenant / mois</p>
                    {learning.volumeDiscountPct > 0 ? (
                      <p className="mt-3 text-sm text-[#1E40AF]">
                        Remise volume de {formatPercentFr(learning.volumeDiscountPct).replace(" %", "")} %.
                      </p>
                    ) : null}
                    {learning.spareLicences > 0 ? (
                      <p className="mt-2 text-sm text-[#4A5468]">
                        Nous vous recommandons {learning.billedLicences} licences : moins cher que {learning.requested},
                        avec {learning.spareLicences} licence{learning.spareLicences > 1 ? "s" : ""} disponible
                        {learning.spareLicences > 1 ? "s" : ""} pour vos futurs apprenants.
                      </p>
                    ) : null}
                  </>
                ) : null}
              </article>

              <article className="rounded-[28px] border border-[#E3E8F2] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold tracking-[-0.02em]">Byound Recruitment</h3>
                    <p className="mt-1 text-sm text-[#5B6478]">Recrutement par les compétences</p>
                  </div>
                  <Switch
                    pressed={recruitmentOn}
                    onToggle={() => setRecruitmentOn((value) => !value)}
                    label="Activer Byound Recruitment"
                  />
                </div>
                <div className="mt-5 grid gap-2" role="radiogroup" aria-label="Formule Recruitment">
                  {RECRUITMENT_PLANS.map((plan) => {
                    const selected = recruitmentPlanId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setRecruitmentPlanId(plan.id)}
                        className={cn(
                          "min-h-11 rounded-2xl border px-4 py-3 text-left text-sm",
                          selected ? "border-[#1E40AF] bg-[#F4F7FC]" : "border-[#E3E8F2]",
                        )}
                      >
                        <span className="font-semibold">{plan.label}</span>
                        <span className="mt-0.5 block text-[#5B6478]">
                          {formatEurHt(plan.monthlyCents)} · {plan.simultaneousOffers} offres simultanées ·{" "}
                          {plan.evaluationsPerMonth} évaluations / mois
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            </div>

            <aside className="mt-8 rounded-[32px] bg-[#0F2A6B] p-6 text-white sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-xl font-extrabold tracking-[-0.02em]">Votre abonnement personnalisé</h3>
                <div className="inline-flex rounded-full bg-white/10 p-1 text-sm">
                  <button
                    type="button"
                    className={cn(
                      "h-11 rounded-full px-4 font-semibold",
                      commitment === "annual" ? "bg-white text-[#0F2A6B]" : "text-white",
                    )}
                    onClick={() => setCommitment("annual")}
                  >
                    Engagement annuel
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "h-11 rounded-full px-4 font-semibold",
                      commitment === "flexible" ? "bg-white text-[#0F2A6B]" : "text-white",
                    )}
                    onClick={() => setCommitment("flexible")}
                  >
                    Sans engagement
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-3" aria-live="polite">
                {!active ? (
                  <p className="text-white/80">Activez au moins une solution</p>
                ) : (
                  quote.lines.map((line) => (
                    <div key={line.module} className="flex items-baseline justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold">{line.label}</p>
                        {line.detail ? <p className="text-white/60">{line.detail}</p> : null}
                      </div>
                      <p className="font-semibold tabular-nums">
                        {line.monthlyCents == null ? "Sur devis" : formatEurHt(line.monthlyCents)}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <p className="mt-8 text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.03em] tabular-nums" aria-live="polite">
                {!active
                  ? "—"
                  : quote.needsQuote && quote.monthlyCents > 0
                    ? `${formatEurHt(quote.monthlyCents)} + devis`
                    : quote.needsQuote && quote.monthlyCents === 0
                      ? "Sur devis"
                      : formatEurHt(quote.monthlyCents)}
              </p>
              {active ? (
                <p className="mt-1 text-sm text-white/70">
                  HT / mois · soit {quote.needsQuote && quote.monthlyCents === 0 ? "devis" : `${formatEurHt(quote.yearlyCents)} HT / an`}
                </p>
              ) : null}
              <p className="mt-4 text-sm text-white/70">
                {commitment === "annual"
                  ? "Engagement 12 mois, paiement mensuel ou annuel."
                  : "Sans engagement : tarifs majorés de 20 %, paiement mensuel."}
              </p>
              <a
                href={quoteHref}
                className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[#0F2A6B]"
              >
                Obtenir mon devis
              </a>
            </aside>
          </div>
        </section>

        <section className="bg-[#F4F7FC] px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <caption className="sr-only">Comparatif des fonctionnalités</caption>
                <thead>
                  <tr className="border-b border-[#E3E8F2]">
                    <th className="py-4 pr-4 font-semibold">Fonctionnalité</th>
                    <th className="py-4 px-4 font-semibold">RH</th>
                    <th className="py-4 px-4 font-semibold">Learning</th>
                    <th className="py-4 px-4 font-semibold">Recruitment</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.label} className="border-b border-[#E3E8F2]">
                      <th scope="row" className="py-4 pr-4 font-medium">
                        {row.label}
                      </th>
                      <td className="py-4 px-4 text-[#4A5468]">{row.rh}</td>
                      <td className="py-4 px-4 text-[#4A5468]">{row.learning}</td>
                      <td className="py-4 px-4 text-[#4A5468]">{row.recruitment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-8 max-w-3xl text-[#4A5468]">
              Encore plus puissant ensemble. Connectés, les modules ouvrent la mobilité interne, les recommandations de
              formation selon les écarts de compétences et la mesure de l&apos;impact professionnel.
            </p>
          </div>
        </section>

        <section id="studio" className="px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">BYOUND STUDIO</p>
            <h2 className="mt-3 text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-[-0.03em]">
              Donnez vie à vos formations.
            </h2>
            <p className="mt-4 max-w-3xl text-lg text-[#4A5468]">
              Nous concevons des expériences pédagogiques uniques, pensées pour vos métiers, vos collaborateurs et vos
              ambitions.
            </p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { n: "01", t: "Production vidéo", d: "Capsules et vidéos pédagogiques." },
                { n: "02", t: "Gamification", d: "Serious games et simulations interactives." },
                { n: "03", t: "Digitalisation", d: "Transformation de vos formations." },
                { n: "04", t: "Ingénierie pédagogique", d: "Conception de parcours sur mesure." },
              ].map((item) => (
                <article key={item.n} className="rounded-[24px] border border-[#E3E8F2] p-6">
                  <p className="text-sm font-bold text-[#1E40AF]">{item.n}</p>
                  <h3 className="mt-3 text-lg font-extrabold tracking-[-0.02em]">{item.t}</h3>
                  <p className="mt-2 text-sm text-[#4A5468]">{item.d}</p>
                </article>
              ))}
            </div>
            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[28px] border border-[#E3E8F2] px-6 py-5 sm:flex-row sm:items-center">
              <p className="font-semibold">Chaque projet est unique.</p>
              <a
                href={demoHref}
                className="inline-flex h-11 items-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
              >
                Parlons de votre projet
              </a>
            </div>
          </div>
        </section>

        <section id="enterprise" className="px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[1200px] rounded-[32px] bg-[#0F2A6B] px-6 py-12 text-white sm:px-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">BYOUND ENTERPRISE</p>
            <h2 className="mt-3 text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-[-0.03em]">
              Une vision globale du potentiel humain.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-white/75">
              Une offre personnalisée réunissant le pilotage des compétences, la formation et le recrutement.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                "Tarification personnalisée",
                "Accompagnement au déploiement sur mesure",
                "Remises multisolutions",
                "Interlocuteur dédié",
              ].map((item) => (
                <li key={item} className="text-sm">
                  {item}
                </li>
              ))}
            </ul>
            <a
              href={demoHref}
              className="mt-8 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#0F2A6B]"
            >
              Parlons de votre entreprise
            </a>
          </div>
        </section>

        <section id="formations" className="bg-[#F4F7FC] px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">FORMATIONS BYOUND</p>
            <h2 className="mt-3 text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-[-0.03em]">
              Des formations animées par nos experts.
            </h2>
            <p className="mt-4 max-w-3xl text-lg text-[#4A5468]">
              Catalogue intra et sur mesure, proposé par Byound en tant qu&apos;organisme de formation. Ces prestations
              sont distinctes des abonnements logiciels et font l&apos;objet d&apos;un devis.
            </p>
            <Link
              href={catalogHref}
              className="mt-8 inline-flex h-11 items-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
            >
              Voir le catalogue
            </Link>
          </div>
        </section>

        <section className="px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-[800px] space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="rounded-[20px] border border-[#E3E8F2] px-5 py-2">
                <summary className="cursor-pointer list-none py-3 text-base font-semibold tracking-[-0.02em]">
                  {item.q}
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-[#4A5468]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="demo" className="px-5 pb-24 sm:px-8">
          <div className="mx-auto max-w-[800px] text-center">
            <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-[-0.03em]">
              Voyons ce que Byound peut faire pour votre entreprise.
            </h2>
            <p className="mt-4 text-lg text-[#4A5468]">
              Un conseiller construit avec vous la configuration adaptée à votre entreprise.
            </p>
            <a
              href={quoteHref}
              className="mt-8 inline-flex h-12 items-center rounded-full bg-[#1E40AF] px-6 text-sm font-semibold text-white"
            >
              Réserver une démonstration
            </a>
            <p className="mt-8 text-sm text-[#5B6478]">Tous les prix sont indiqués hors taxes, en euros.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
