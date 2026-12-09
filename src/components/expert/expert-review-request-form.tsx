"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ExpertReviewRequestForm() {
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [missionLabel, setMissionLabel] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        void fetch("/api/expert/review-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientName, clientEmail, missionLabel }),
        })
          .then(async (res) => {
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || "Envoi impossible.");
            toast.success("Demande d’avis envoyée.");
            setClientName("");
            setClientEmail("");
            setMissionLabel("");
          })
          .catch((error) => toast.error(error instanceof Error ? error.message : "Envoi impossible."))
          .finally(() => setBusy(false));
      }}
    >
      <p className="text-sm text-[#9096A3]">
        Envoyez le lien uniquement à un client avec qui vous avez réellement travaillé. Byound relit l’avis avant publication.
      </p>
      <input
        className="w-full rounded-2xl bg-[#1E2130] px-4 py-3 text-sm outline-none"
        placeholder="Nom du client"
        value={clientName}
        onChange={(event) => setClientName(event.target.value)}
        required
      />
      <input
        className="w-full rounded-2xl bg-[#1E2130] px-4 py-3 text-sm outline-none"
        type="email"
        placeholder="E-mail du client"
        value={clientEmail}
        onChange={(event) => setClientEmail(event.target.value)}
        required
      />
      <input
        className="w-full rounded-2xl bg-[#1E2130] px-4 py-3 text-sm outline-none"
        placeholder="Mission ou formation (facultatif)"
        value={missionLabel}
        onChange={(event) => setMissionLabel(event.target.value)}
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#07080B] disabled:opacity-60"
      >
        {busy ? "Envoi…" : "Envoyer la demande d’avis"}
      </button>
    </form>
  );
}
