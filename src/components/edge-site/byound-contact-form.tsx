"use client";

import { useState, type FormEvent } from "react";

import { EdgePremiumButton } from "@/components/edge-site/premium/edge-premium-button";
import { cn } from "@/lib/utils";

type Audience = "particulier" | "entreprise";

const fieldClass =
  "mt-1.5 h-12 w-full rounded-xl border border-black/10 bg-white px-3.5 text-sm text-[#070b1f] outline-none placeholder:text-black/30 focus:border-[#3b82f6]";

export function ByoundContactForm() {
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [audience, setAudience] = useState<Audience | "">("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!audience) {
      setError("Indiquez si vous êtes un particulier ou une entreprise.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lastName,
          firstName,
          audience,
          companyName: audience === "entreprise" ? companyName : "",
          phone,
          email,
          message,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Envoi impossible.");
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Envoi impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-[28px] border border-black/[0.08] bg-white p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3b82f6]">Contact</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[#070b1f]">Merci pour votre message.</h2>
        <p className="mt-3 text-sm leading-relaxed text-black/55">
          L’équipe Byound vous recontacte rapidement.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="rounded-[28px] border border-black/[0.08] bg-white p-6 shadow-[0_16px_40px_rgba(7,11,31,0.08)] sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#070b1f]">
          Nom
          <input
            required
            name="lastName"
            autoComplete="family-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className={fieldClass}
            disabled={submitting}
          />
        </label>
        <label className="text-sm font-medium text-[#070b1f]">
          Prénom
          <input
            required
            name="firstName"
            autoComplete="given-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className={fieldClass}
            disabled={submitting}
          />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-[#070b1f]">Vous êtes</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["particulier", "Particulier"],
              ["entreprise", "Entreprise"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setAudience(value)}
              className={cn(
                "h-12 rounded-xl border text-sm font-semibold transition",
                audience === value
                  ? "border-[#3b82f6] bg-[#3b82f6]/10 text-[#070b1f]"
                  : "border-black/10 bg-white text-black/55 hover:border-black/20",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      {audience === "entreprise" ? (
        <label className="mt-4 block text-sm font-medium text-[#070b1f]">
          Nom de l’organisation
          <input
            name="companyName"
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
            className={fieldClass}
            disabled={submitting}
          />
        </label>
      ) : null}

      <label className="mt-4 block text-sm font-medium text-[#070b1f]">
        Téléphone
        <input
          required
          type="tel"
          name="phone"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={fieldClass}
          disabled={submitting}
        />
      </label>

      <label className="mt-4 block text-sm font-medium text-[#070b1f]">
        E-mail <span className="font-normal text-black/40">(facultatif)</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={fieldClass}
          disabled={submitting}
        />
      </label>

      <label className="mt-4 block text-sm font-medium text-[#070b1f]">
        Message
        <textarea
          required
          name="message"
          rows={5}
          minLength={8}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Dites-nous comment nous pouvons vous aider."
          className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-3 text-sm text-[#070b1f] outline-none placeholder:text-black/30 focus:border-[#3b82f6]"
          disabled={submitting}
        />
      </label>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

      <div className="mt-6">
        <EdgePremiumButton type="submit" variant="primary" shape="revolut" className="w-full sm:w-auto">
          {submitting ? "Envoi…" : "Envoyer le message"}
        </EdgePremiumButton>
      </div>
    </form>
  );
}
