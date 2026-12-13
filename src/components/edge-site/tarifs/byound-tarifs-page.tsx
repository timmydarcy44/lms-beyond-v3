"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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

type Props = {
  demoHref: string;
  catalogHref: string;
  className?: string;
};

const FAQ = [
  {
    q: "Puis-je souscrire un seul module ?",
    a: "Oui. RH, Learning et Recruitment s'utilisent séparément ou ensemble. Vous pouvez ajouter un module à tout moment.",
  },
  {
    q: "Quelle différence entre engagement annuel, paiement annuel et sans engagement ?",
    a: "Les tarifs affichés correspondent à un engagement de 12 mois, payé chaque mois. Le paiement annuel règle les 12 mois en une fois, avec 20 % de remise. Sans engagement, les tarifs sont majorés de 20 % et facturés chaque mois.",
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
        "relative inline-flex h-8 w-[44px] shrink-0 items-center rounded-full border transition",
        pressed ? "border-[#1E40AF] bg-[#1E40AF]" : "border-[#E3E8F2] bg-[#E3E8F2]",
      )}
    >
      <span
        className={cn(
          "inline-block h-6 w-6 rounded-full bg-white transition-transform",
          pressed ? "translate-x-[16px]" : "translate-x-[2px]",
        )}
      />
    </button>
  );
}

function QuoteLeadModal({
  amountLabel,
  quoteInput,
  onClose,
}: {
  amountLabel: string;
  quoteInput: {
    employees: number;
    rh: boolean;
    learning: { enabled: boolean; learners: number };
    recruitment: { enabled: boolean; plan: RecruitmentPlan };
    commitment: Commitment;
  };
  onClose: () => void;
}) {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/public/saas-quote-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          website,
          quote: quoteInput,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Envoi impossible pour le moment.");
        return;
      }
      setSent(true);
    } catch {
      setError("Envoi impossible pour le moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1220]/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="quote-lead-title">
      <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-[0_24px_80px_rgba(15,30,80,0.28)]">
        {sent ? (
          <div>
            <h2 id="quote-lead-title" className="text-xl font-extrabold tracking-[-0.03em]">
              Demande envoyée
            </h2>
            <p className="mt-2 text-sm text-[#4A5468]">
              Nous préparons votre devis {amountLabel} HT / mois et nous vous appelons pour le parcourir.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#1E40AF] text-sm font-semibold text-white"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="space-y-3">
            <h2 id="quote-lead-title" className="text-xl font-extrabold tracking-[-0.03em]">
              Obtenir mon devis
            </h2>
            <p className="text-sm text-[#4A5468]">
              Configuration : {amountLabel} HT / mois. Un conseiller vous envoie le devis et planifie l’appel.
            </p>
            <label className="block text-sm font-semibold">
              Entreprise
              <input
                required
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                className="mt-1 h-11 w-full rounded-2xl border border-[#E3E8F2] px-4 font-normal"
              />
            </label>
            <label className="block text-sm font-semibold">
              Nom et prénom
              <input
                required
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                className="mt-1 h-11 w-full rounded-2xl border border-[#E3E8F2] px-4 font-normal"
              />
            </label>
            <label className="block text-sm font-semibold">
              E-mail professionnel
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 h-11 w-full rounded-2xl border border-[#E3E8F2] px-4 font-normal"
              />
            </label>
            <label className="block text-sm font-semibold">
              Téléphone
              <input
                required
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="mt-1 h-11 w-full rounded-2xl border border-[#E3E8F2] px-4 font-normal"
              />
            </label>
            <div className="hidden" aria-hidden>
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
            </div>
            {error ? <p className="text-sm text-[#B42318]">{error}</p> : null}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-[#E3E8F2] text-sm font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#1E40AF] text-sm font-semibold text-white"
              >
                {busy ? "Envoi…" : "Envoyer"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function quoteAmountLabel(
  quote: ReturnType<typeof buildQuote>,
  active: boolean,
): string {
  if (!active) return "—";
  if (quote.needsQuote && quote.monthlyCents > 0) return `${formatEurHt(quote.monthlyCents)} + devis`;
  if (quote.needsQuote && quote.monthlyCents === 0) return "Sur devis";
  return formatEurHt(quote.monthlyCents);
}

export function ByoundTarifsPage({ demoHref, catalogHref, className }: Props) {
  const [employeesText, setEmployeesText] = useState("120");
  const [rh, setRh] = useState(true);
  const [learningOn, setLearningOn] = useState(true);
  const [learnersText, setLearnersText] = useState("120");
  const [recruitmentOn, setRecruitmentOn] = useState(true);
  const [recruitmentPlanId, setRecruitmentPlanId] = useState<RecruitmentPlan>("pro");
  const [commitment, setCommitment] = useState<Commitment>("annual");
  const [cardInView, setCardInView] = useState(true);
  const [ctaInView, setCtaInView] = useState(false);
  const [liveAmount, setLiveAmount] = useState("");
  const [quoteLeadOpen, setQuoteLeadOpen] = useState(false);
  const quoteCardRef = useRef<HTMLElement | null>(null);
  const ctaRef = useRef<HTMLElement | null>(null);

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
  const amountLabel = quoteAmountLabel(quote, active);
  const showFloatingBar = !cardInView && !ctaInView;

  useEffect(() => {
    const timeout = window.setTimeout(() => setLiveAmount(amountLabel), 500);
    return () => window.clearTimeout(timeout);
  }, [amountLabel]);

  useEffect(() => {
    const card = quoteCardRef.current;
    const cta = ctaRef.current;
    if (!card || !cta || typeof IntersectionObserver === "undefined") return undefined;
    const cardObserver = new IntersectionObserver(
      ([entry]) => setCardInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.12 },
    );
    const ctaObserver = new IntersectionObserver(
      ([entry]) => setCtaInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    cardObserver.observe(card);
    ctaObserver.observe(cta);
    return () => {
      cardObserver.disconnect();
      ctaObserver.disconnect();
    };
  }, []);

  const quoteCard = (
    <aside
      ref={quoteCardRef}
      className="relative w-full overflow-hidden rounded-[22px] p-6 text-white min-[1100px]:sticky min-[1100px]:top-[84px] min-[1100px]:w-[380px] min-[1100px]:shrink-0"
      style={{
        background: "linear-gradient(165deg, #1D3FAF 0%, #16307E 72%)",
      }}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full"
        style={{ background: "radial-gradient(circle, #3E63E6 0%, transparent 70%)" }}
        aria-hidden
      />
      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
          Votre abonnement personnalisé
        </p>
        <div className="mt-3 flex flex-wrap gap-1 rounded-[22px] bg-white/10 p-1 text-[12px]">
          {(
            [
              { id: "annual" as const, label: "Engagement annuel" },
              { id: "prepaid" as const, label: "Paiement annuel" },
              { id: "flexible" as const, label: "Sans engagement" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              className={cn(
                "h-9 flex-1 rounded-full px-2 font-semibold",
                commitment === option.id ? "bg-white text-[#16307E]" : "text-white",
              )}
              onClick={() => setCommitment(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="mt-5 text-[46px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
          {amountLabel}
        </p>
        {active ? (
          <p className="mt-2 text-sm text-white/80">
            {commitment === "prepaid" ? "HT / mois équivalent · " : "HT / mois · soit "}
            {quote.needsQuote && quote.monthlyCents === 0
              ? "devis"
              : `${formatEurHt(quote.yearlyCents)} HT / an${commitment === "prepaid" ? " (−20 %)" : ""}`}
          </p>
        ) : (
          <p className="mt-2 text-sm text-white/80">Activez au moins une solution</p>
        )}
        <div className="mt-5 space-y-3 border-t border-white/20 pt-4">
          {active
            ? quote.lines.map((line) => (
                <div key={line.module} className="flex items-baseline justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold">{line.label}</p>
                    {line.detail ? <p className="text-white/65">{line.detail}</p> : null}
                  </div>
                  <p className="font-semibold tabular-nums">
                    {line.monthlyCents == null ? "Sur devis" : formatEurHt(line.monthlyCents)}
                  </p>
                </div>
              ))
            : null}
        </div>
        <button
          type="button"
          disabled={!active}
          onClick={() => setQuoteLeadOpen(true)}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[#16307E] disabled:opacity-50"
        >
          Obtenir mon devis
        </button>
        <p className="mt-3 text-xs text-white/70">
          {commitment === "annual"
            ? "Engagement 12 mois, paiement mensuel."
            : commitment === "prepaid"
              ? "Paiement annuel en une fois : 20 % de remise."
              : "Sans engagement : tarifs majorés de 20 %, paiement mensuel."}
        </p>
      </div>
    </aside>
  );

  return (
    <div className={cn(className, "bg-white text-[#0B1220] antialiased")}>
      <header className="sticky top-0 z-30 h-16 border-b border-[#E3E8F2] bg-white/90 backdrop-blur">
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
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
          >
            Réserver une démo
          </a>
        </div>
      </header>

      <main id="top" className={showFloatingBar ? "pb-[88px]" : undefined}>
        <section className="px-5 pb-[22px] pt-11 sm:px-8">
          <div className="mx-auto max-w-[1200px] text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">TARIFS</p>
            <h1 className="mt-3 text-[clamp(1.7rem,3.2vw,46px)] font-extrabold leading-[1.05] tracking-[-1.8px] lg:whitespace-nowrap">
              Votre potentiel. Votre plateforme.
            </h1>
            <p className="mt-3 text-base text-[#4A5468] sm:text-[17px] lg:whitespace-nowrap">
              Choisissez les solutions dont vous avez besoin. Faites-les évoluer avec votre entreprise.
            </p>
          </div>
        </section>

        <section id="solutions" className="px-5 pb-4 sm:px-8">
          <div className="mx-auto grid max-w-[1200px] gap-3 lg:grid-cols-3">
            {[
              {
                name: "RH",
                kicker: "À partir de",
                title: "Pilotez les compétences.",
                price: "69 €",
                unit: "HT / mois",
                items: ["Cartographie des compétences", "Évaluations collaborateurs", "Analytics RH", "Open Badges"],
              },
              {
                name: "Learning",
                kicker: "Tarif standard",
                title: "Transformez l'apprentissage.",
                price: "8 €",
                unit: "HT / apprenant / mois",
                items: ["LMS intelligent", "Byound AI", "Gamification", "Learning Analytics"],
              },
              {
                name: "Recruitment",
                kicker: "À partir de",
                title: "Recrutez au-delà du CV.",
                price: "149 €",
                unit: "HT / mois",
                items: ["ATS intégré", "Matching par compétences", "Évaluation des candidats", "Vivier de talents"],
              },
            ].map((card) => (
              <article key={card.name} className="rounded-[20px] border border-[#E3E8F2] bg-white px-5 py-[18px]">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5B6478]">{card.name}</p>
                  <p className="text-[11px] font-semibold text-[#5B6478]">{card.kicker}</p>
                </div>
                <h2 className="mt-1.5 text-[17px] font-extrabold tracking-[-0.02em]">{card.title}</h2>
                <p className="mt-1.5 text-[30px] font-extrabold leading-none tracking-[-0.03em] text-[#1E40AF]">
                  {card.price}
                  <span className="ml-1.5 text-[13px] font-semibold text-[#5B6478]">{card.unit}</span>
                </p>
                <p className="mt-3 overflow-hidden text-ellipsis whitespace-nowrap text-[12.5px] leading-snug text-[#4A5468]">
                  {card.items.join(" · ")}
                </p>
              </article>
            ))}
          </div>
          <p className="mx-auto mt-3 max-w-[1200px] text-center text-xs text-[#5B6478]">
            Tarifs HT avec engagement annuel. Remises selon le volume de licences.
          </p>
        </section>

        <section id="configurateur" className="bg-[#F3F6FC] px-5 pb-12 pt-7 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <div className="flex flex-col gap-1 min-[900px]:flex-row min-[900px]:items-baseline min-[900px]:gap-4">
              <h2 className="text-[28px] font-extrabold tracking-[-0.03em]">Construisez votre Byound.</h2>
              <p className="text-[15px] text-[#4A5468]">Une plateforme qui évolue avec votre entreprise.</p>
            </div>

            <div className="mt-7 grid items-start gap-5 max-[1099px]:grid-cols-1 min-[1100px]:grid-cols-[minmax(0,1fr)_380px]">
              <div className="min-[1100px]:col-start-1 min-[1100px]:row-start-1">
                <div className="flex flex-col gap-3 min-[720px]:flex-row min-[720px]:items-center">
                  <label className="shrink-0 text-sm font-semibold" htmlFor="employees-count">
                    Combien de collaborateurs compte votre entreprise ?
                  </label>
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
                    className="h-11 w-full rounded-2xl border border-[#E3E8F2] bg-white px-4 min-[720px]:w-24"
                  />
                </div>

                <div className="mt-5 space-y-3">
                  <article className="rounded-[18px] border border-[#E3E8F2] bg-white px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">Byound RH</h3>
                        <p className="text-sm text-[#5B6478]">Pilotage des compétences · {rhBand.label}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="text-right text-lg font-extrabold tabular-nums">
                          {rhBand.monthlyCents == null
                            ? "Sur devis"
                            : formatEurHt(
                                quote.lines.find((line) => line.module === "rh")?.monthlyCents ?? rhBand.monthlyCents,
                              )}
                        </p>
                        <Switch pressed={rh} onToggle={() => setRh((value) => !value)} label="Activer Byound RH" />
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-[#5B6478]">HT / mois</p>
                  </article>

                  <article className="rounded-[18px] border border-[#E3E8F2] bg-white px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">Byound Learning</h3>
                        <p className="text-sm text-[#5B6478]">Formation et intelligence artificielle</p>
                      </div>
                      <Switch
                        pressed={learningOn}
                        onToggle={() => setLearningOn((value) => !value)}
                        label="Activer Byound Learning"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="text-sm font-medium" htmlFor="learners-count">
                        Nombre d&apos;apprenants
                      </label>
                      <input
                        id="learners-count"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={learnersText}
                        onChange={(event) => setLearnersText(event.target.value)}
                        className="h-10 w-24 rounded-2xl border border-[#E3E8F2] px-3"
                      />
                      <button
                        type="button"
                        className="inline-flex h-10 items-center rounded-full border border-[#E3E8F2] px-3 text-sm font-semibold"
                        onClick={() => setLearnersText(String(employees))}
                      >
                        Tous les collaborateurs
                      </button>
                      {learningOn && learning && learning.unitCents > 0 ? (
                        <>
                          <p className="text-lg font-extrabold tabular-nums">{formatEurHt(learning.unitCents)}</p>
                          <p className="text-xs text-[#5B6478]">HT / apprenant / mois</p>
                          {learning.volumeDiscountPct > 0 ? (
                            <p className="text-sm text-[#1E40AF]">
                              Remise volume de {formatPercentFr(learning.volumeDiscountPct).replace(" %", "")} %.
                            </p>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                    {learningOn && learning && Number.isFinite(requestedLearners) && requestedLearners >= 2500 ? (
                      <p className="mt-2 text-sm text-[#4A5468]">Au-delà de 2 500 apprenants, parlons-en.</p>
                    ) : null}
                    {learningOn && learning && learning.spareLicences > 0 ? (
                      <p className="mt-2 text-sm text-[#4A5468]">
                        Nous vous recommandons {learning.billedLicences} licences : moins cher que {learning.requested},
                        avec {learning.spareLicences} licence{learning.spareLicences > 1 ? "s" : ""} disponible
                        {learning.spareLicences > 1 ? "s" : ""} pour vos futurs apprenants.
                      </p>
                    ) : null}
                  </article>

                  <article className="rounded-[18px] border border-[#E3E8F2] bg-white px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">Byound Recruitment</h3>
                        <p className="text-sm text-[#5B6478]">Recrutement par les compétences</p>
                      </div>
                      <Switch
                        pressed={recruitmentOn}
                        onToggle={() => setRecruitmentOn((value) => !value)}
                        label="Activer Byound Recruitment"
                      />
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Formule Recruitment">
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
                              "min-h-11 rounded-2xl border px-3 py-2 text-left text-sm",
                              selected ? "border-[#1E40AF] bg-[#F4F7FC]" : "border-[#E3E8F2]",
                            )}
                          >
                            <span className="font-semibold">{plan.label}</span>
                            <span className="mt-0.5 block text-xs text-[#5B6478]">
                              {formatEurHt(plan.monthlyCents)} · {plan.simultaneousOffers} offres simultanées ·{" "}
                              {plan.evaluationsPerMonth} évaluations / mois
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                </div>
              </div>
              <div className="max-[1099px]:order-first min-[1100px]:col-start-2 min-[1100px]:row-start-1">
                {quoteCard}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white px-5 py-[50px] sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="text-2xl font-extrabold tracking-[-0.03em]">Comparatif des fonctionnalités</h2>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <caption className="sr-only">Comparatif des fonctionnalités</caption>
                <thead>
                  <tr className="border-b border-[#E3E8F2]">
                    <th className="py-3 pr-4 font-semibold">Fonctionnalité</th>
                    <th className="px-4 py-3 font-semibold">RH</th>
                    <th className="px-4 py-3 font-semibold">Learning</th>
                    <th className="px-4 py-3 font-semibold">Recruitment</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.label} className="border-b border-[#E3E8F2]">
                      <th scope="row" className="py-3 pr-4 font-medium">
                        {row.label}
                      </th>
                      <td className="px-4 py-3 text-[#4A5468]">{row.rh}</td>
                      <td className="px-4 py-3 text-[#4A5468]">{row.learning}</td>
                      <td className="px-4 py-3 text-[#4A5468]">{row.recruitment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-6 max-w-3xl text-[#4A5468]">
              Encore plus puissant ensemble. Connectés, les modules ouvrent la mobilité interne, les recommandations de
              formation selon les écarts de compétences et la mesure de l&apos;impact professionnel.
            </p>
          </div>
        </section>

        <section id="studio" className="px-5 py-[50px] sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">BYOUND STUDIO</p>
            <h2 className="mt-2 text-[clamp(1.6rem,3vw,2.25rem)] font-extrabold tracking-[-0.03em]">
              Donnez vie à vos formations.
            </h2>
            <p className="mt-3 max-w-3xl text-[16px] text-[#4A5468]">
              Nous concevons des expériences pédagogiques uniques, pensées pour vos métiers, vos collaborateurs et vos
              ambitions.
            </p>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { n: "01", t: "Production vidéo", d: "Capsules et vidéos pédagogiques." },
                { n: "02", t: "Gamification", d: "Serious games et simulations interactives." },
                { n: "03", t: "Digitalisation", d: "Transformation de vos formations." },
                { n: "04", t: "Ingénierie pédagogique", d: "Conception de parcours sur mesure." },
              ].map((item) => (
                <article key={item.n} className="rounded-[20px] border border-[#E3E8F2] p-5">
                  <p className="text-sm font-bold text-[#1E40AF]">{item.n}</p>
                  <h3 className="mt-2 text-lg font-extrabold tracking-[-0.02em]">{item.t}</h3>
                  <p className="mt-2 text-sm text-[#4A5468]">{item.d}</p>
                </article>
              ))}
            </div>
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-[#E3E8F2] px-6 py-4 sm:flex-row sm:items-center">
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

        <section id="enterprise" className="px-5 py-[50px] sm:px-8">
          <div
            className="mx-auto max-w-[1200px] rounded-[26px] px-6 py-10 text-white sm:px-12"
            style={{ background: "linear-gradient(165deg, #1D3FAF 0%, #16307E 78%)" }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">BYOUND ENTERPRISE</p>
            <h2 className="mt-2 text-[clamp(1.6rem,3vw,2.25rem)] font-extrabold tracking-[-0.03em]">
              Une vision globale du potentiel humain.
            </h2>
            <p className="mt-3 max-w-2xl text-[16px] text-white/80">
              Une offre personnalisée réunissant le pilotage des compétences, la formation et le recrutement.
            </p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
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
              className="mt-7 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#16307E]"
            >
              Parlons de votre entreprise
            </a>
          </div>
        </section>

        <section id="formations" className="bg-[#F3F6FC] px-5 py-[50px] sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">FORMATIONS BYOUND</p>
            <h2 className="mt-2 text-[clamp(1.6rem,3vw,2.25rem)] font-extrabold tracking-[-0.03em]">
              Des formations animées par nos experts.
            </h2>
            <p className="mt-3 max-w-3xl text-[16px] text-[#4A5468]">
              Catalogue intra et sur mesure, proposé par Byound en tant qu&apos;organisme de formation. Ces prestations
              sont distinctes des abonnements logiciels et font l&apos;objet d&apos;un devis.
            </p>
            <Link
              href={catalogHref}
              className="mt-6 inline-flex h-11 items-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
            >
              Voir le catalogue
            </Link>
          </div>
        </section>

        <section className="px-5 py-[50px] sm:px-8">
          <div className="mx-auto max-w-[800px] space-y-3">
            <h2 className="mb-4 text-2xl font-extrabold tracking-[-0.03em]">Questions fréquentes</h2>
            {FAQ.map((item) => (
              <details key={item.q} className="rounded-[16px] border border-[#E3E8F2] px-5 py-1">
                <summary className="cursor-pointer list-none py-3 text-base font-semibold tracking-[-0.02em]">
                  {item.q}
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-[#4A5468]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="demo" ref={ctaRef} className="px-5 pb-[50px] sm:px-8">
          <div className="mx-auto max-w-[800px] text-center">
            <h2 className="text-[clamp(1.6rem,3vw,2.25rem)] font-extrabold tracking-[-0.03em]">
              Voyons ce que Byound peut faire pour votre entreprise.
            </h2>
            <p className="mt-3 text-[16px] text-[#4A5468]">
              Un conseiller construit avec vous la configuration adaptée à votre entreprise.
            </p>
            <a
              href={quoteHref}
              className="mt-6 inline-flex h-12 items-center rounded-full bg-[#1E40AF] px-6 text-sm font-semibold text-white"
            >
              Réserver une démonstration
            </a>
            <p className="mt-6 text-sm text-[#5B6478]">Tous les prix sont indiqués hors taxes, en euros.</p>
          </div>
        </section>
      </main>

      <div
        className={cn(
          "fixed inset-x-0 z-40 flex justify-center transition-all duration-300",
          showFloatingBar ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
        style={{ bottom: "max(20px, env(safe-area-inset-bottom))" }}
        aria-hidden={!showFloatingBar}
      >
        <div
          className="flex w-[calc(100%-24px)] max-w-[720px] items-center justify-between gap-3 rounded-full bg-[#16307E] px-4 py-2.5 text-white shadow-[0_16px_40px_rgba(15,30,80,0.35)] max-[640px]:w-full max-[640px]:max-w-none max-[640px]:rounded-none max-[640px]:px-4"
          style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-white/75">Votre Byound</p>
            <p className="truncate text-lg font-extrabold tabular-nums leading-tight">
              {amountLabel}
              <span className="ml-1 text-sm font-semibold text-white/80">HT / mois</span>
            </p>
            <span className="sr-only" aria-live="polite">
              {liveAmount} hors taxes par mois
            </span>
          </div>
          <button
            type="button"
            tabIndex={showFloatingBar ? 0 : -1}
            onClick={() => setQuoteLeadOpen(true)}
            className="inline-flex h-10 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#16307E]"
          >
            Obtenir mon devis
          </button>
        </div>
      </div>
      {quoteLeadOpen ? (
        <QuoteLeadModal amountLabel={amountLabel} quoteInput={input} onClose={() => setQuoteLeadOpen(false)} />
      ) : null}
    </div>
  );
}
