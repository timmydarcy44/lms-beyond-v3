"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  computeApprenticePay,
  formatEuro,
  SMIC_BRUT_MENSUEL,
  type AgeBand,
  type CompanySize,
  type ContractYear,
  type DiplomaLevel,
  type PreparedTrack,
} from "@/lib/alternance/apprentice-pay";
import { formatSmicEffectiveDate, SMIC_FALLBACK, type SmicSnapshot } from "@/lib/alternance/smic";

const STEPS = ["Âge", "Diplôme", "Contrat", "Cursus", "Entreprise"] as const;

const AGE: Array<{ id: AgeBand; label: string; hint: string }> = [
  { id: "u18", label: "Moins de 18 ans", hint: "Mineur" },
  { id: "a18_20", label: "18 à 20 ans", hint: "Jeune majeur" },
  { id: "a21_25", label: "21 à 25 ans", hint: "Jeune adulte" },
  { id: "a26", label: "26 ans et plus", hint: "SMIC plein" },
];

const DIPLOMA: Array<{ id: DiplomaLevel; label: string }> = [
  { id: "none", label: "Aucun diplôme" },
  { id: "cap", label: "CAP / BEP" },
  { id: "bac", label: "Bac" },
  { id: "bac2", label: "Bac+2" },
  { id: "bac3", label: "Bac+3 ou plus" },
];

const YEAR: Array<{ id: ContractYear; label: string; hint: string }> = [
  { id: 1, label: "1re année", hint: "Premier contrat sur ce diplôme" },
  { id: 2, label: "2e année", hint: "Contrat déjà engagé" },
  { id: 3, label: "3e année", hint: "Fin de cycle" },
];

const TRACK: Array<{ id: PreparedTrack; label: string }> = [
  { id: "ntc", label: "NTC · Business & sales" },
  { id: "mem", label: "MEM · Retail & luxury" },
  { id: "rem", label: "REM · Management" },
  { id: "rdc", label: "RDC · Business development" },
  { id: "rpms", label: "RPMS · Médico-social" },
];

const SIZE: Array<{ id: CompanySize; label: string }> = [
  { id: "lt11", label: "Moins de 11 salariés" },
  { id: "lt250", label: "11 à 249 salariés" },
  { id: "gte250", label: "250 salariés et plus" },
];

export default function RecruterUnAlternantPage() {
  const [step, setStep] = useState(0);
  const [ageBand, setAgeBand] = useState<AgeBand>("a18_20");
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

  return (
    <main className="min-h-screen bg-[#070014] text-white">
      <div className="relative mx-auto min-h-screen max-w-md overflow-hidden px-5 pb-16 pt-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(120%_80%_at_50%_0%,#7B4DFF_0%,#3B1D8F_42%,#070014_78%)]"
        />
        <header className="relative z-10 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-white/80">
            Byound
          </Link>
          <p className="text-xs text-white/60">
            {step + 1} / {STEPS.length}
          </p>
        </header>

        <section className="relative z-10 mt-14 text-center">
          <p className="text-sm font-medium text-white/70">Coût mensuel entreprise</p>
          <p className="mt-2 text-5xl font-extrabold tracking-tight">{formatEuro(pay.companyCostMonthly)}</p>
          <p className="mt-3 text-sm text-white/70">
            Le jeune perçoit {formatEuro(pay.youngGrossMonthly)} brut · {pay.percent} % du SMIC
          </p>
        </section>

        <section className="relative z-10 mt-10 rounded-[28px] bg-[#121018] p-5 shadow-[0_-20px_60px_rgba(0,0,0,0.45)]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">{STEPS[step]}</p>
          <h1 className="mt-2 text-xl font-extrabold">
            {step === 0 && "Quel âge a le jeune ?"}
            {step === 1 && "Quel est son dernier diplôme ?"}
            {step === 2 && "Quelle année de contrat ?"}
            {step === 3 && "Quel cursus prépare-t-il ?"}
            {step === 4 && "Quelle taille d’entreprise ?"}
          </h1>
          <div className="mt-4 space-y-2">
            {step === 0
              ? AGE.map((item) => (
                  <Choice key={item.id} active={ageBand === item.id} label={item.label} hint={item.hint} onClick={() => setAgeBand(item.id)} />
                ))
              : null}
            {step === 1
              ? DIPLOMA.map((item) => (
                  <Choice key={item.id} active={lastDiploma === item.id} label={item.label} onClick={() => setLastDiploma(item.id)} />
                ))
              : null}
            {step === 2
              ? YEAR.map((item) => (
                  <Choice key={item.id} active={year === item.id} label={item.label} hint={item.hint} onClick={() => setYear(item.id)} />
                ))
              : null}
            {step === 3
              ? TRACK.map((item) => (
                  <Choice key={item.id} active={track === item.id} label={item.label} onClick={() => setTrack(item.id)} />
                ))
              : null}
            {step === 4
              ? SIZE.map((item) => (
                  <Choice key={item.id} active={companySize === item.id} label={item.label} onClick={() => setCompanySize(item.id)} />
                ))
              : null}
          </div>
          <div className="mt-5 flex gap-2">
            {step > 0 ? (
              <button type="button" className="h-12 flex-1 rounded-full bg-white/10 font-semibold" onClick={() => setStep((s) => s - 1)}>
                Retour
              </button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <button type="button" className="h-12 flex-1 rounded-full bg-white font-extrabold text-black" onClick={() => setStep((s) => s + 1)}>
                Continuer
              </button>
            ) : null}
          </div>
        </section>

        <section className="relative z-10 mt-4 overflow-hidden rounded-[28px] bg-[#121018]">
          <Row icon="💶" title="Salaire brut du jeune" value={formatEuro(pay.youngGrossMonthly)} />
          <Row icon="🏦" title="Net estimé" value={formatEuro(pay.youngNetMonthly)} />
          <Row icon="🏢" title="Coût entreprise / mois" value={formatEuro(pay.companyCostMonthly)} />
          <Row icon="📅" title="Coût entreprise / an" value={formatEuro(pay.companyCostYearly)} />
          <Row
            icon="🎁"
            title="Aide à l’embauche (1re année)"
            value={pay.aideYearly ? formatEuro(pay.aideYearly) : "0 €"}
          />
          <Row icon="✅" title="Reste à charge / an" value={formatEuro(pay.companyNetYearly)} last />
        </section>
        <p className="relative z-10 mt-4 text-center text-[11px] leading-relaxed text-white/40">
          Estimation indicative · SMIC brut {formatEuro(smic.monthlyBrut)} / mois (35 h) · en vigueur
          depuis le {formatSmicEffectiveDate(smic.effectiveOn)}
          {smic.source === "insee" ? " · source INSEE." : " · dernière valeur connue (INSEE indisponible)."}
          {" "}
          Barème légal d’apprentissage. Hors conventions collectives plus favorables. Vérifiez les
          aides en vigueur avant d’embaucher.
        </p>
        <p className="relative z-10 mt-4 text-center">
          <Link href="/ecole/candidater" className="text-sm font-semibold text-[#C9B8FF]">
            Recruter avec Byound School →
          </Link>
        </p>
      </div>
    </main>
  );
}

function Choice({
  active,
  label,
  hint,
  onClick,
}: {
  active: boolean;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${
        active ? "bg-[#6E5BFF] text-white" : "bg-white/5 text-white"
      }`}
    >
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint ? <span className="block text-xs text-white/60">{hint}</span> : null}
      </span>
      <span className={`h-5 w-5 rounded-full border ${active ? "border-white bg-white" : "border-white/30"}`} />
    </button>
  );
}

function Row({ icon, title, value, last }: { icon: string; title: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3.5 ${last ? "" : "border-b border-white/6"}`}>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/8 text-lg">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
      </div>
      <p className="text-sm font-bold text-white/80">{value}</p>
    </div>
  );
}
