"use client";

import { useState, type FormEvent } from "react";

import { CFA_SPECIALIZATIONS, type CfaSpecialization } from "@/lib/cfa-applications";

export function AlternativeBtsBrochureForm({
  specialization,
  sourceDetail,
  accent,
  pickSpecialization = false,
  triggerClassName,
}: {
  specialization: CfaSpecialization;
  sourceDetail: string;
  accent: string;
  pickSpecialization?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [lead, setLead] = useState({ lastName: "", firstName: "", email: "", phone: "" });
  const [chosen, setChosen] = useState<CfaSpecialization>(specialization);
  const [contactConsent, setContactConsent] = useState(false);

  async function requestPdf(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/ecole/program-brochure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...lead,
          specialization: chosen,
          contactConsent,
          sourceDetail,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Téléchargement impossible.");
      setOpen(false);
      window.open(String(result.downloadUrl), "_blank", "noopener,noreferrer");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Téléchargement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          triggerClassName ??
          "inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 bg-transparent px-6 text-sm font-semibold text-white transition hover:bg-white/10"
        }
      >
        Télécharger la plaquette
      </button>
    );
  }

  return (
    <form
      onSubmit={requestPdf}
      className="w-full max-w-md space-y-3 rounded-2xl border border-[#1C2443] bg-[#0E1430] p-4"
    >
      <p className="text-sm font-semibold text-white">Recevoir la plaquette</p>
      {pickSpecialization ? (
        <select
          required
          value={chosen}
          onChange={(e) => setChosen(e.target.value as CfaSpecialization)}
          className="w-full rounded-xl border border-[#1C2443] bg-[#070C1C] px-3 py-2 text-sm text-white outline-none"
        >
          {CFA_SPECIALIZATIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label} · {item.group}
            </option>
          ))}
        </select>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          required
          value={lead.lastName}
          onChange={(e) => setLead({ ...lead, lastName: e.target.value })}
          placeholder="Nom"
          className="rounded-xl border border-[#1C2443] bg-[#070C1C] px-3 py-2 text-sm text-white outline-none placeholder:text-white/30"
        />
        <input
          required
          value={lead.firstName}
          onChange={(e) => setLead({ ...lead, firstName: e.target.value })}
          placeholder="Prénom"
          className="rounded-xl border border-[#1C2443] bg-[#070C1C] px-3 py-2 text-sm text-white outline-none placeholder:text-white/30"
        />
      </div>
      <input
        required
        type="email"
        value={lead.email}
        onChange={(e) => setLead({ ...lead, email: e.target.value })}
        placeholder="E-mail"
        className="w-full rounded-xl border border-[#1C2443] bg-[#070C1C] px-3 py-2 text-sm text-white outline-none placeholder:text-white/30"
      />
      <input
        required
        value={lead.phone}
        onChange={(e) => setLead({ ...lead, phone: e.target.value })}
        placeholder="Téléphone"
        className="w-full rounded-xl border border-[#1C2443] bg-[#070C1C] px-3 py-2 text-sm text-white outline-none placeholder:text-white/30"
      />
      <label className="flex items-start gap-2 text-xs leading-relaxed text-white/60">
        <input
          type="checkbox"
          checked={contactConsent}
          onChange={(e) => setContactConsent(e.target.checked)}
          className="mt-0.5"
        />
        J’accepte d’être recontacté·e par Byound au sujet de cette formation.
      </label>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting || !contactConsent}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold text-[#070C1C] disabled:opacity-40"
          style={{ backgroundColor: accent }}
        >
          {submitting ? "Envoi…" : "Recevoir la plaquette"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-11 rounded-full px-4 text-sm text-white/50"
        >
          Annuler
        </button>
      </div>
    </form>
  );
}
