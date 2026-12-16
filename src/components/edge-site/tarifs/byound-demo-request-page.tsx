"use client";

import { useEffect, useState, type FormEvent } from "react";
import { parseQuoteInputFromUnknown } from "@/lib/edge-site/pricing/quote-request";
import type { QuoteInput } from "@/lib/edge-site/pricing/types";

const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-[#E3E8F2] bg-white px-4 py-3 text-sm text-[#0B1220] outline-none focus:border-[#1E40AF]";

export function ByoundDemoRequestPage({
  tarifsHref,
  className,
}: {
  tarifsHref: string;
  className?: string;
}) {
  const [quote, setQuote] = useState<QuoteInput | null>(null);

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

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/public/demo-callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          role,
          message,
          website,
          quote,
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
    <div className={className} id="demo">
      <div className="mx-auto max-w-[640px] px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5B6478]">DÉMONSTRATION</p>
        <h1 className="mt-3 text-[clamp(1.7rem,3.2vw,2.5rem)] font-extrabold leading-[1.1] tracking-[-0.04em] text-[#0B1220]">
          Nous vous rappelons pour fixer le rendez-vous.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#4A5468]">
          Laissez vos coordonnées. Un conseiller Byound vous appelle pour convenir d’un créneau — vous n’avez pas à
          choisir d’horaire ici.
        </p>

        {sent ? (
          <div className="mt-10 rounded-[24px] border border-[#E3E8F2] bg-white p-6 sm:p-8">
            <h2 className="text-xl font-extrabold tracking-[-0.03em]">Demande envoyée</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5468]">
              Merci. Nous vous rappelons au {phone} pour convenir du rendez-vous de démonstration.
            </p>
            <a
              href={tarifsHref}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
            >
              Retour aux tarifs
            </a>
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="mt-10 space-y-4 rounded-[24px] border border-[#E3E8F2] bg-white p-6 sm:p-8">
            <label className="block text-sm font-semibold text-[#0B1220]">
              Nom et prénom
              <input
                required
                autoComplete="name"
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B1220]">
              Entreprise
              <input
                required
                autoComplete="organization"
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B1220]">
              Téléphone
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B1220]">
              E-mail professionnel
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B1220]">
              Fonction <span className="font-normal text-[#8A93A8]">(facultatif)</span>
              <input value={role} onChange={(event) => setRole(event.target.value)} className={fieldClass} />
            </label>
            <label className="block text-sm font-semibold text-[#0B1220]">
              Message <span className="font-normal text-[#8A93A8]">(facultatif)</span>
              <textarea
                rows={3}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                className={fieldClass}
                placeholder="Contexte, effectif, besoin…"
              />
            </label>
            <label className="hidden">
              Site web
              <input value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" />
            </label>
            {error ? <p className="text-sm text-[#B42318]">{error}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#1E40AF] text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Envoi…" : "Être rappelé pour la démo"}
            </button>
            <p className="text-center text-xs text-[#8A93A8]">
              Pas de créneau à choisir : nous vous appelons pour caler le rendez-vous.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
