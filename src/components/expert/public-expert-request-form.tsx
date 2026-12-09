"use client";

import { useState } from "react";

export function PublicExpertRequestForm({
  slug,
  firstName,
  formations,
}: {
  slug: string;
  firstName: string;
  formations: Array<{ id: string; title: string }>;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    const res = await fetch(`/api/experts/${encodeURIComponent(slug)}/intervention-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        website: data.get("website"),
        company: data.get("company"),
        contactName: data.get("contactName"),
        contactEmail: data.get("contactEmail"),
        contactPhone: data.get("contactPhone"),
        need: data.get("need"),
        headcount: data.get("headcount"),
        periodLabel: data.get("periodLabel"),
        formationTitle: data.get("formationTitle"),
      }),
    });
    if (!res.ok) {
      const out = await res.json().catch(() => ({}));
      setMessage(out.error || "Envoi impossible pour le moment.");
      setStatus("error");
      return;
    }
    form.reset();
    setStatus("ok");
  }

  if (status === "ok") {
    return (
      <p className="text-sm leading-relaxed text-[#3A3F4D]">
        Merci. Un conseiller Byound vous répond sous 48 h. Le devis et la facture seront établis par Byound.
      </p>
    );
  }

  return (
    <form id="demande" onSubmit={(event) => void onSubmit(event)} className="space-y-3">
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input name="company" required placeholder="Entreprise" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      <input name="contactName" required placeholder="Votre nom" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      <input name="contactEmail" type="email" required placeholder="E-mail professionnel" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      <input name="contactPhone" placeholder="Téléphone (optionnel)" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      {formations.length ? (
        <select name="formationTitle" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm">
          <option value="">Formation souhaitée (optionnel)</option>
          {formations.map((item) => (
            <option key={item.id} value={item.title}>
              {item.title}
            </option>
          ))}
        </select>
      ) : null}
      <input name="headcount" placeholder="Nombre de participants" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      <input name="periodLabel" placeholder="Période souhaitée" className="w-full rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm" />
      <textarea
        name="need"
        required
        minLength={20}
        rows={4}
        placeholder={`Votre besoin pour ${firstName || "cet expert"}`}
        className="w-full resize-none rounded-2xl border border-black/10 bg-[#F6F7FB] px-4 py-3 text-sm"
      />
      {status === "error" ? <p className="text-sm text-[#9B2C2C]">{message}</p> : null}
      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-full bg-[#0B1024] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
      >
        {status === "sending" ? "Envoi…" : "Demander une intervention"}
      </button>
    </form>
  );
}
