"use client";

import Link from "next/link";
import { Award, Check, Play, Target, TrendingUp, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { parseQuoteInputFromUnknown } from "@/lib/edge-site/pricing/quote-request";
import type { QuoteInput } from "@/lib/edge-site/pricing/types";
import {
  DEMO_COMPANY_SIZE_OPTIONS,
  DEMO_INTEREST_OPTIONS,
  parseDemoCallbackBody,
  type DemoCompanySize,
  type DemoInterest,
} from "@/lib/edge-site/demo-request";

const fieldClass =
  "h-[50px] w-full rounded-[14px] border border-[#E3E7F0] bg-[#F6F7FB] px-4 text-[15px] text-[#0B1220] outline-none transition-[border-color,box-shadow] placeholder:text-[#9AA3B8] focus:border-[#2347C8] focus:ring-[3px] focus:ring-[rgba(35,71,200,0.15)]";
const errorClass = "mt-1.5 text-[13px] text-[#C45B5B]";
const labelClass = "text-[13px] font-medium text-[#3A4560]";
const pillBase =
  "inline-flex h-10 items-center rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors";

const SEE: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Target,
    title: "Les compétences de vos équipes",
    body: "Cartographie par métier, écarts à combler, entretiens et suivi.",
  },
  {
    icon: Play,
    title: "Votre LMS, prêt à l’emploi",
    body: "Le catalogue Byound et la création de vos propres formations.",
  },
  {
    icon: Award,
    title: "Les Open Badges",
    body: "Des compétences prouvées, vérifiables et partageables.",
  },
  {
    icon: TrendingUp,
    title: "Le pilotage",
    body: "Progression, résultats et financement de vos formations.",
  },
];

function firstNameOf(contactName: string) {
  return contactName.trim().split(/\s+/)[0] || "vous";
}

export function ByoundDemoRequestPage({
  tarifsHref: _tarifsHref,
  platformHref,
  className,
}: {
  tarifsHref: string;
  platformHref: string;
  className?: string;
}) {
  const [quote, setQuote] = useState<QuoteInput | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [companySize, setCompanySize] = useState<DemoCompanySize | "">("");
  const [interests, setInterests] = useState<DemoInterest[]>([]);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"contactName" | "companyName" | "email" | "phone", string>>
  >({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [animateCheck, setAnimateCheck] = useState(false);

  const contactRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (search.get("source") !== "tarifs" && !search.get("employees")) return;
    setQuote(
      parseQuoteInputFromUnknown({
        employees: search.get("employees"),
        rh: search.get("rh"),
        learning: search.get("learning"),
        learners: search.get("learners"),
        recruitment: search.get("recruitment"),
        recruitment_plan: search.get("recruitment_plan"),
        commitment: search.get("commitment"),
      }),
    );
  }, []);

  function focusFirstError(next: typeof fieldErrors) {
    const order = [
      ["contactName", contactRef],
      ["companyName", companyRef],
      ["phone", phoneRef],
      ["email", emailRef],
    ] as const;
    for (const [key, ref] of order) {
      if (next[key]) {
        ref.current?.focus();
        return;
      }
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = parseDemoCallbackBody({
      companyName,
      contactName,
      email,
      phone,
      role,
      message,
      website,
      companySize: companySize || null,
      interests,
      quote,
    });
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
      setError(parsed.error);
      focusFirstError(parsed.fieldErrors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const response = await fetch("/api/public/demo-callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: typeof fieldErrors;
      };
      if (!response.ok) {
        const next = payload.fieldErrors ?? {};
        setFieldErrors(next);
        setError(payload.error || "Envoi impossible pour le moment.");
        focusFirstError(next);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setSent(true);
      if (reduce) setAnimateCheck(true);
      else {
        setAnimateCheck(false);
        window.setTimeout(() => setAnimateCheck(true), 20);
      }
    } catch {
      setError("Envoi impossible pour le moment.");
    } finally {
      setBusy(false);
    }
  }

  function onSizeKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const values = DEMO_COMPANY_SIZE_OPTIONS.map((item) => item.value);
    const current = companySize ? values.indexOf(companySize) : -1;
    const delta = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const next = values[(current + delta + values.length) % values.length];
    setCompanySize(next);
  }

  function toggleInterest(value: DemoInterest) {
    setInterests((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  const formCard = (
    <div className="min-h-[560px] rounded-[30px] bg-white px-[34px] py-7 shadow-[0_30px_80px_rgba(27,42,107,0.12)] min-[1100px]:py-[30px]">
      {sent ? (
        <div className="flex min-h-[500px] flex-col items-center justify-center px-2 text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full bg-[#E7F7EE] text-[#1F8A4C] ${
              animateCheck ? "scale-100 opacity-100" : "scale-75 opacity-0"
            }`}
            style={{ transition: "transform 200ms ease, opacity 200ms ease" }}
            aria-hidden
          >
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </div>
          <p className="mt-6 text-[22px] font-extrabold leading-snug text-[#0B1220]">
            C’est noté, {firstNameOf(contactName)}. Un conseiller Byound vous appelle pour fixer le rendez-vous.
          </p>
          <Link
            href={platformHref}
            className="mt-6 text-[14px] font-semibold text-[#2347C8] underline-offset-4 hover:underline"
          >
            Découvrir la plateforme en attendant
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <h2 className="text-[22px] font-extrabold tracking-[-0.03em] text-[#0B1220]">
            Être rappelé pour une démo
          </h2>
          <p className="mt-1 text-[14.5px] text-[#5B6478]">Gratuit et sans engagement.</p>

          <div className="mt-4 grid gap-2.5 min-[640px]:grid-cols-2">
            <div>
              <label htmlFor="demo-name" className={labelClass}>
                Nom et prénom <span className="text-[#2347C8]">*</span>
              </label>
              <input
                id="demo-name"
                ref={contactRef}
                className={`${fieldClass} mt-1.5`}
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                autoComplete="name"
                aria-invalid={Boolean(fieldErrors.contactName)}
                aria-describedby={fieldErrors.contactName ? "demo-name-error" : undefined}
              />
              {fieldErrors.contactName ? (
                <p id="demo-name-error" className={errorClass}>
                  {fieldErrors.contactName}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="demo-role" className={labelClass}>
                Fonction <span className="font-normal text-[#8A93AE]">(facultatif)</span>
              </label>
              <input
                id="demo-role"
                className={`${fieldClass} mt-1.5`}
                value={role}
                onChange={(event) => setRole(event.target.value)}
                autoComplete="organization-title"
              />
            </div>
            <div>
              <label htmlFor="demo-company" className={labelClass}>
                Entreprise <span className="text-[#2347C8]">*</span>
              </label>
              <input
                id="demo-company"
                ref={companyRef}
                className={`${fieldClass} mt-1.5`}
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                autoComplete="organization"
                aria-invalid={Boolean(fieldErrors.companyName)}
                aria-describedby={fieldErrors.companyName ? "demo-company-error" : undefined}
              />
              {fieldErrors.companyName ? (
                <p id="demo-company-error" className={errorClass}>
                  {fieldErrors.companyName}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="demo-phone" className={labelClass}>
                Téléphone <span className="text-[#2347C8]">*</span>
              </label>
              <input
                id="demo-phone"
                ref={phoneRef}
                className={`${fieldClass} mt-1.5`}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                inputMode="tel"
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? "demo-phone-error" : undefined}
              />
              {fieldErrors.phone ? (
                <p id="demo-phone-error" className={errorClass}>
                  {fieldErrors.phone}
                </p>
              ) : null}
            </div>
            <div className="min-[640px]:col-span-2">
              <label htmlFor="demo-email" className={labelClass}>
                E-mail professionnel <span className="text-[#2347C8]">*</span>
              </label>
              <input
                id="demo-email"
                ref={emailRef}
                className={`${fieldClass} mt-1.5`}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="nom@entreprise.fr"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "demo-email-error" : undefined}
              />
              {fieldErrors.email ? (
                <p id="demo-email-error" className={errorClass}>
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>
          </div>

          <p className={`${labelClass} mt-3.5`}>Effectif</p>
          <div
            role="radiogroup"
            aria-label="Effectif"
            className="mt-2 flex flex-wrap gap-2"
            onKeyDown={onSizeKey}
          >
            {DEMO_COMPANY_SIZE_OPTIONS.map((option) => {
              const checked = companySize === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  tabIndex={checked || (!companySize && option.value === "1-10") ? 0 : -1}
                  className={`${pillBase} ${
                    checked
                      ? "border-[#2347C8] bg-[#2347C8] text-white"
                      : "border-[#E3E7F0] bg-white text-[#3A4560] hover:border-[#2347C8]/40"
                  }`}
                  onClick={() => setCompanySize((current) => (current === option.value ? "" : option.value))}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <p className={`${labelClass} mt-3.5`}>Ce qui vous intéresse <span className="font-normal text-[#8A93AE]">(plusieurs choix)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_INTEREST_OPTIONS.map((option) => {
              const pressed = interests.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={pressed}
                  className={`${pillBase} ${
                    pressed
                      ? "border-[#2347C8] bg-[#2347C8] text-white"
                      : "border-[#E3E7F0] bg-white text-[#3A4560] hover:border-[#2347C8]/40"
                  }`}
                  onClick={() => toggleInterest(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="demo-message" className={`${labelClass} mt-3.5 block`}>
            Message <span className="font-normal text-[#8A93AE]">(facultatif)</span>
          </label>
          <textarea
            id="demo-message"
            className="mt-1.5 h-[64px] w-full resize-none rounded-[14px] border border-[#E3E7F0] bg-[#F6F7FB] px-4 py-2.5 text-[15px] text-[#0B1220] outline-none placeholder:text-[#9AA3B8] focus:border-[#2347C8] focus:ring-[3px] focus:ring-[rgba(35,71,200,0.15)] min-[1100px]:h-[76px]"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Contexte, besoin, échéance…"
          />

          <div className="hidden" aria-hidden="true">
            <label htmlFor="demo-website">Site</label>
            <input id="demo-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          {error && !fieldErrors.contactName && !fieldErrors.companyName && !fieldErrors.email && !fieldErrors.phone ? (
            <p className={`${errorClass} text-center`} role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-4 inline-flex h-[58px] w-full items-center justify-center rounded-full bg-[#2347C8] text-[16px] font-semibold text-white shadow-[0_12px_28px_rgba(35,71,200,0.32)] disabled:opacity-60"
          >
            {busy ? "Envoi…" : "Être rappelé pour la démo →"}
          </button>
          <p className="mt-3 text-center text-[12px] leading-relaxed text-[#7A8498]">
            Vos données servent uniquement à vous recontacter.{" "}
            <Link href="/confidentialite" className="underline underline-offset-2 hover:text-[#2347C8]">
              Politique de confidentialité
            </Link>
          </p>
        </form>
      )}
    </div>
  );

  const argumentRest = (
    <>
      <p className="mt-8 text-[12px] font-extrabold tracking-[1.6px] text-[#8A93AE]">CE QUE VOUS VERREZ</p>
      <ul className="mt-3.5 space-y-3.5">
        {SEE.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.title} className="flex gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E8EDFF] text-[#2347C8]">
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              </span>
              <span>
                <span className="block text-[15.5px] font-bold text-[#0B1220]">{item.title}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-[#5B6478]">{item.body}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 rounded-[22px] border border-[#E3E7F0] bg-white px-5 py-4 sm:px-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-0">
          {[
            { n: 1, title: "Vous remplissez", body: "1 minute, sans choisir d’horaire" },
            { n: 2, title: "On vous rappelle", body: "Pour caler le rendez-vous" },
            { n: 3, title: "La démo", body: "Centrée sur vos cas" },
          ].map((step, index) => (
            <div key={step.n} className="relative px-1 sm:px-3">
              {index < 2 ? (
                <span
                  className="pointer-events-none absolute left-[28px] top-[15px] hidden h-px bg-[#E3E7F0] sm:block"
                  style={{ width: "calc(100% - 12px)" }}
                  aria-hidden
                />
              ) : null}
              <span
                className={`relative z-[1] flex h-[30px] w-[30px] items-center justify-center rounded-full text-[13px] font-bold ${
                  step.n === 1
                    ? "bg-[#0B1220] text-white"
                    : "border border-[#C5CAD6] bg-white text-[#0B1220]"
                }`}
              >
                {step.n}
              </span>
              <p className="mt-3 text-[14.5px] font-bold text-[#0B1220]">{step.title}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-[#5B6478]">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <div className={className} id="demo">
      <section
        className="px-5 py-12 sm:px-8 min-[1100px]:px-[120px] min-[1100px]:pb-[72px] min-[1100px]:pt-[48px]"
        style={{
          backgroundColor: "#F4F6FB",
          backgroundImage:
            "radial-gradient(ellipse 70% 55% at 92% 0%, #DCE4FF 0%, rgba(220, 228, 255, 0) 45%)",
        }}
      >
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 min-[1100px]:grid-cols-[minmax(0,1fr)_560px] min-[1100px]:grid-rows-[auto_auto] min-[1100px]:gap-x-20 min-[1100px]:gap-y-0">
          <div>
            <p className="inline-flex rounded-full bg-[#E8EDFF] px-3 py-1 text-[12px] font-extrabold tracking-[1.6px] text-[#2347C8]">
              DÉMONSTRATION
            </p>
            <h1 className="mt-5 max-w-[640px] text-[40px] font-extrabold leading-[1.02] tracking-[-2.4px] text-[#0B1220] min-[1100px]:text-[58px]">
              Voyez Byound sur
              <br />
              <span className="text-[#2347C8]">vos</span> équipes.
            </h1>
            <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-[#5B6478]">
              Laissez vos coordonnées. Un conseiller Byound vous rappelle pour fixer le créneau qui vous arrange,
              puis vous montre la plateforme à partir de vos besoins.
            </p>
          </div>
          <div className="min-[1100px]:col-start-2 min-[1100px]:row-span-2">{formCard}</div>
          <div>{argumentRest}</div>
        </div>
      </section>
    </div>
  );
}
