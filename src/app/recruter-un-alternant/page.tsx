"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  computeApprenticePay,
  DIPLOMA_SHORT,
  formatEuro,
  formatEuroCompact,
  PREPARED_LEVEL,
  SMIC_BRUT_MENSUEL,
  theoreticalHiringAid,
  type AgeBand,
  type CompanySize,
  type ContractYear,
  type DiplomaLevel,
  type PreparedTrack,
} from "@/lib/alternance/apprentice-pay";
import { formatSmicEffectiveDate, SMIC_FALLBACK, type SmicSnapshot } from "@/lib/alternance/smic";

const STEPS = [
  { id: "company", label: "Votre entreprise" },
  { id: "youth", label: "Le jeune" },
  { id: "contract", label: "Le contrat" },
  { id: "track", label: "Le cursus" },
  { id: "result", label: "Votre résultat" },
] as const;

const AGE: Array<{ id: AgeBand; label: string; hint: string }> = [
  { id: "u18", label: "Moins de 18 ans", hint: "27 % du SMIC en 1re année" },
  { id: "a18_20", label: "18 à 20 ans", hint: "43 % du SMIC en 1re année" },
  { id: "a21_25", label: "21 à 25 ans", hint: "53 % du SMIC en 1re année" },
  { id: "a26", label: "26 ans et plus", hint: "100 % du SMIC" },
];

const DIPLOMA: Array<{ id: DiplomaLevel; label: string; hint: string }> = [
  { id: "none", label: "Aucun diplôme", hint: "Pas de majoration" },
  { id: "cap", label: "CAP / BEP", hint: "Niveau 3" },
  { id: "bac", label: "Bac", hint: "Niveau 4" },
  { id: "bac2", label: "Bac+2", hint: "Niveau 5" },
  { id: "bac3", label: "Bac+3 ou plus", hint: "Niveau 6" },
];

const YEAR: Array<{ id: ContractYear; label: string; hint: string }> = [
  { id: 1, label: "1re année", hint: "Nos titres pro durent 1 an — c’est le cas NTC, MEM, RDC…" },
  { id: 2, label: "2e année", hint: "Hors titres Byound (contrats plus longs)" },
  { id: 3, label: "3e année", hint: "Hors titres Byound (contrats plus longs)" },
];

const TRACK: Array<{ id: PreparedTrack; label: string; hint: string }> = [
  { id: "ntc", label: "NTC · Business & sales", hint: "Négociateur technico-commercial" },
  { id: "mem", label: "MEM · Retail & luxury", hint: "Manager d’établissement marchand" },
  { id: "rem", label: "REM · Management", hint: "Intitulé à préciser" },
  { id: "rdc", label: "RDC · Business development", hint: "Responsable du développement commercial" },
  { id: "rpms", label: "RPMS · Médico-social", hint: "Responsable de petite et moyenne structure" },
];

const SIZE: Array<{ id: CompanySize; label: string; hint: string }> = [
  { id: "lt11", label: "Moins de 11 salariés", hint: "Éligible à l’aide, si les autres critères sont réunis" },
  { id: "lt250", label: "11 à 249 salariés", hint: "Éligible à l’aide, si les autres critères sont réunis" },
  { id: "gte250", label: "250 salariés et plus", hint: "L’aide unique à l’embauche ne s’applique pas" },
];

const TRACK_CODE: Record<PreparedTrack, string> = {
  ntc: "NTC",
  mem: "MEM",
  rem: "REM",
  rdc: "RDC",
  rpms: "RPMS",
};

const SIZE_AIDE: Record<CompanySize, string> = {
  lt11: "moins de 250 salariés",
  lt250: "moins de 250 salariés",
  gte250: "250 salariés et plus",
};

function trackBadge(track: PreparedTrack): string {
  const level = PREPARED_LEVEL[track];
  const aid = theoreticalHiringAid(track);
  if (!aid) return "[niveau]";
  return `${DIPLOMA_SHORT[level]} · aide ${formatEuroCompact(aid)}`;
}

export default function RecruterUnAlternantPage() {
  const [step, setStep] = useState(0);
  const [ageBand, setAgeBand] = useState<AgeBand>("a21_25");
  const [lastDiploma, setLastDiploma] = useState<DiplomaLevel>("bac");
  const [year, setYear] = useState<ContractYear>(1);
  const [track, setTrack] = useState<PreparedTrack>("ntc");
  const [companySize, setCompanySize] = useState<CompanySize>("lt250");
  const [smic, setSmic] = useState<SmicSnapshot>(SMIC_FALLBACK);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/public/smic")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SmicSnapshot | null) => {
        if (cancelled || !data?.monthlyBrut || !data.effectiveOn) return;
        setSmic(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const pay = useMemo(
    () =>
      computeApprenticePay({
        ageBand,
        lastDiploma,
        year,
        track,
        companySize,
        smicMonthly: smic.monthlyBrut || SMIC_BRUT_MENSUEL,
      }),
    [ageBand, lastDiploma, year, track, companySize, smic.monthlyBrut],
  );

  const mailto = useMemo(() => {
    const trackMeta = TRACK.find((item) => item.id === track);
    const sizeMeta = SIZE.find((item) => item.id === companySize);
    const ageMeta = AGE.find((item) => item.id === ageBand);
    const body = [
      "Bonjour,",
      "",
      "Je souhaite recevoir la simulation détaillée pour recruter un alternant.",
      "",
      `Entreprise : ${sizeMeta?.label ?? companySize}`,
      `Âge : ${ageMeta?.label ?? ageBand}`,
      `Dernier diplôme : ${DIPLOMA.find((item) => item.id === lastDiploma)?.label ?? lastDiploma}`,
      `Année de contrat : ${year}`,
      `Cursus : ${trackMeta?.label ?? track}`,
      "",
      `Salaire brut du jeune : ${formatEuro(pay.youngGrossMonthly)} / mois (${pay.percent} % du SMIC)`,
      `Coût mensuel entreprise : ${formatEuro(pay.companyCostMonthly)}`,
      `Aide de l’État : ${pay.aideYearly ? formatEuro(pay.aideYearly) : "0 €"}`,
      `Reste à charge année ${year} : ${formatEuro(pay.companyNetYearly)}`,
      `SMIC en vigueur depuis le ${formatSmicEffectiveDate(smic.effectiveOn)}`,
      "",
      "Merci.",
    ].join("\n");
    return `mailto:contact@byound.fr?subject=${encodeURIComponent("Simulation — recruter un alternant")}&body=${encodeURIComponent(body)}`;
  }, [ageBand, lastDiploma, year, track, companySize, pay, smic.effectiveOn]);

  const kicker = `Étape ${step + 1} sur ${STEPS.length} · ${STEPS[step].label}`;
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <main className="min-h-screen bg-[#070014] text-white">
      <div className="flex min-h-screen flex-col min-[1100px]:flex-row">
        <section className="relative flex min-w-0 flex-1 flex-col px-5 py-8 min-[1100px]:px-16 min-[1100px]:py-10">
          <header className="flex items-start justify-between gap-4">
            <Link href="/" className="text-[22px] font-extrabold tracking-tight">
              Byound
            </Link>
            <p className="hidden text-sm text-white/45 min-[700px]:block">Simulateur · recruter un alternant</p>
          </header>

          <ol className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {STEPS.map((item, index) => {
              const done = index < step;
              const current = index === step;
              return (
                <li key={item.id} className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      done
                        ? "bg-[#22C55E] text-white"
                        : current
                          ? "bg-white text-[#070014]"
                          : "border border-white/25 text-white/40"
                    }`}
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  <span className={current ? "font-semibold text-white" : done ? "text-white/80" : "text-white/40"}>
                    {item.label}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#6E5BFF]" style={{ width: `${progress}%` }} />
          </div>

          <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{kicker}</p>
          <h1 className="mt-3 max-w-[760px] text-[32px] font-extrabold leading-[1.1] min-[1100px]:text-[40px]">
            {step === 0 && "Quelle est la taille de votre entreprise ?"}
            {step === 1 && "Qui allez-vous recruter ?"}
            {step === 2 && "Quelle est l’année du contrat ?"}
            {step === 3 && "Quel cursus prépare-t-il ?"}
            {step === 4 && "Voici votre investissement réel"}
          </h1>
          <p className="mt-3 max-w-[760px] text-base text-white/55">
            {step === 0 && "L’effectif détermine si vous pouvez bénéficier de l’aide à l’embauche."}
            {step === 1 && "L’âge et le dernier diplôme fixent le pourcentage du SMIC versé au jeune."}
            {step === 2 &&
              "Nos titres professionnels se préparent en 1 an. NTC puis RDC, c’est un nouveau contrat d’un an, pas une 2e année NTC."}
            {step === 3 &&
              "Le niveau du diplôme fixe le montant de l’aide. NTC (Bac+2) puis RDC (Bac+3) : deux titres, deux contrats, deux aides possibles."}
            {step === 4 && "Vous pouvez revenir sur chaque étape pour ajuster le scénario avant de nous écrire."}
          </p>

          <div className="mt-8 max-w-[760px] space-y-6">
            {step === 0
              ? SIZE.map((item) => (
                  <Choice
                    key={item.id}
                    active={companySize === item.id}
                    label={item.label}
                    hint={item.hint}
                    onClick={() => setCompanySize(item.id)}
                  />
                ))
              : null}

            {step === 1 ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/35">Âge</p>
                {AGE.map((item) => (
                  <Choice
                    key={item.id}
                    active={ageBand === item.id}
                    label={item.label}
                    hint={item.hint}
                    onClick={() => setAgeBand(item.id)}
                  />
                ))}
                <p className="pt-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/35">
                  Dernier diplôme obtenu
                </p>
                {DIPLOMA.map((item) => (
                  <Choice
                    key={item.id}
                    active={lastDiploma === item.id}
                    label={item.label}
                    hint={item.hint}
                    onClick={() => setLastDiploma(item.id)}
                  />
                ))}
              </>
            ) : null}

            {step === 2
              ? YEAR.map((item) => (
                  <Choice
                    key={item.id}
                    active={year === item.id}
                    label={item.label}
                    hint={item.hint}
                    onClick={() => setYear(item.id)}
                  />
                ))
              : null}

            {step === 3
              ? TRACK.map((item) => (
                  <Choice
                    key={item.id}
                    active={track === item.id}
                    label={item.label}
                    hint={item.hint}
                    badge={trackBadge(item.id)}
                    onClick={() => setTrack(item.id)}
                  />
                ))
              : null}

            {step === 4 ? (
              <div className="space-y-2">
                {[
                  SIZE.find((item) => item.id === companySize)?.label,
                  AGE.find((item) => item.id === ageBand)?.label,
                  DIPLOMA.find((item) => item.id === lastDiploma)?.label,
                  YEAR.find((item) => item.id === year)?.label,
                  TRACK.find((item) => item.id === track)?.label,
                ].map((label) => (
                  <div key={label} className="flex h-16 items-center rounded-[20px] bg-white/5 px-5 text-sm font-semibold">
                    {label}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-8 flex max-w-[760px] gap-3 pb-10">
            {step > 0 ? (
              <button
                type="button"
                className="h-14 flex-1 rounded-full bg-[#2A2438] text-base font-semibold"
                onClick={() => setStep((value) => value - 1)}
              >
                Retour
              </button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className={`h-14 rounded-full bg-white text-base font-extrabold text-black ${step > 0 ? "flex-[2]" : "flex-1"}`}
                onClick={() => setStep((value) => value + 1)}
              >
                Continuer
              </button>
            ) : (
              <Link
                href="/ecole/candidater"
                className="flex h-14 flex-[2] items-center justify-center rounded-full bg-white text-base font-extrabold text-black"
              >
                Recruter avec Byound School
              </Link>
            )}
          </div>
        </section>

        <aside className="relative flex w-full flex-col bg-[linear-gradient(180deg,#5B45E8_0%,#3A2BB0_46%,#1C1660_100%)] min-[1100px]:sticky min-[1100px]:top-0 min-[1100px]:h-screen min-[1100px]:w-[520px] min-[1100px]:shrink-0">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(80%_80%_at_50%_0%,rgba(255,255,255,0.22),transparent_70%)]"
          />
          <div className="relative flex h-full flex-col px-7 py-10 min-[1100px]:px-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">
              Votre investissement réel · année {year}
            </p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-[56px] font-extrabold leading-none tracking-tight min-[1100px]:text-[64px]">
                {formatEuro(pay.aideYearly ? pay.companyNetMonthly : pay.companyCostMonthly)}
              </span>
              <span className="text-lg font-semibold text-white/70">/ mois</span>
            </p>
            <p className="mt-3 text-sm text-white/75">
              {pay.aideYearly
                ? `après l’aide de l’État, au lieu de ${formatEuro(pay.companyCostMonthly)} de coût mensuel`
                : `coût mensuel entreprise, hors aide de l’État`}
            </p>

            {pay.aideYearly ? (
              <div className="mt-8 flex items-center gap-4 rounded-[22px] bg-white/12 px-4 py-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#22C55E] text-lg font-extrabold text-white">
                  €
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white/80">
                    Aide à l’embauche · {TRACK_CODE[track]}, niveau {DIPLOMA_SHORT[PREPARED_LEVEL[track]]}
                  </p>
                  <p className="text-[28px] font-extrabold leading-tight text-white">
                    − {formatEuroCompact(pay.aideYearly)}
                  </p>
                  <p className="text-xs text-white/60">
                    Versée la 1re année · entreprise de {SIZE_AIDE[companySize]}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-8 rounded-[22px] bg-white/10 px-4 py-4 text-sm text-white/75">
                Pas d’aide à l’embauche dans ce scénario
                {companySize === "gte250"
                  ? " : votre effectif dépasse 249 salariés."
                  : year !== 1
                    ? " : l’aide n’est versée que la première année."
                    : "."}
              </div>
            )}

            <dl className="mt-6 space-y-0 text-sm">
              <Line icon="◆" label="Salaire brut du jeune" value={`${formatEuro(pay.youngGrossMonthly)} / mois`} />
              <Line icon="⌂" label="Coût mensuel entreprise" value={formatEuro(pay.companyCostMonthly)} />
              <Line icon="Σ" label="Coût sur 12 mois" value={formatEuro(pay.companyCostYearly)} />
              <Line
                icon="↓"
                label="Aide de l’État"
                value={pay.aideYearly ? `− ${formatEuro(pay.aideYearly)}` : "0 €"}
                accent={Boolean(pay.aideYearly)}
              />
              <Line icon="☰" label="Formation Byound" value="Prise en charge OPCO*" />
              <Line icon="✓" label={`Reste à charge année ${year}`} value={formatEuro(pay.companyNetYearly)} last />
            </dl>

            <div className="mt-6 rounded-[18px] bg-white/10 px-4 py-3 text-[12px] leading-relaxed text-white/80">
              <p className="font-bold text-white">NTC puis RDC, l’année d’après ?</p>
              <p className="mt-1">
                Oui, si vous signez un <span className="font-semibold">nouveau contrat</span> pour le RDC : ce n’est
                pas la même certification, l’aide peut être versée à nouveau — 2 000 € la 1re année du contrat RDC
                (moins de 250 salariés).
              </p>
              <p className="mt-1 text-white/65">
                Le NTC est un titre professionnel en 1 an : il n’y a pas de 2e année NTC. Le RDC est un nouveau
                contrat d’un an, avec son propre droit à l’aide. Pas de 2e aide si vous recontractualisez le même
                titre avec le même jeune.
              </p>
            </div>
            <p className="mt-auto pt-6 text-[11px] leading-relaxed text-white/55">
              Barème en vigueur pour les contrats conclus depuis le 8 mars 2026 et commencés avant le 1er janvier
              2027. Simulation indicative, hors cas particuliers. *Selon le niveau de prise en charge de votre OPCO.
              SMIC brut {formatEuro(smic.monthlyBrut)} / mois (35 h), en vigueur depuis le{" "}
              {formatSmicEffectiveDate(smic.effectiveOn)}
              {smic.source === "insee" ? " · source INSEE." : "."}
            </p>
            <a
              href={mailto}
              className="mt-6 flex h-14 items-center justify-center rounded-full bg-white text-base font-extrabold text-[#3A2BB0]"
            >
              Recevoir ma simulation détaillée
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}

function Choice({
  active,
  label,
  hint,
  badge,
  onClick,
}: {
  active: boolean;
  label: string;
  hint?: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-4 rounded-[20px] px-5 text-left transition ${
        active ? "bg-[#6E5BFF] shadow-[0_0_36px_rgba(110,91,255,0.45)]" : "bg-white/[0.06]"
      }`}
    >
      <span className="min-w-0 flex-1 py-3">
        <span className="block text-[15px] font-bold">{label}</span>
        {hint ? <span className="block text-[13px] text-white/55">{hint}</span> : null}
      </span>
      {badge ? (
        <span className={`shrink-0 text-xs font-semibold ${active ? "text-white/80" : "text-white/40"}`}>{badge}</span>
      ) : null}
      <span
        className={`h-5 w-5 shrink-0 rounded-full border ${active ? "border-white bg-white" : "border-white/30"}`}
      />
    </button>
  );
}

function Line({
  icon,
  label,
  value,
  accent,
  last,
}: {
  icon: string;
  label: string;
  value: string;
  accent?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 py-3 ${last ? "" : "border-b border-white/10"}`}>
      <span className="w-4 text-center text-white/50">{icon}</span>
      <dt className="flex-1 text-white/80">{label}</dt>
      <dd className={`font-semibold ${accent ? "text-[#86EFAC]" : "text-white"}`}>{value}</dd>
    </div>
  );
}
