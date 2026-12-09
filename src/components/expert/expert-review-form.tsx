"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ExpertReviewForm({ token }: { token: string }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return <p className="mt-8 rounded-3xl bg-white/8 px-5 py-4 text-sm">Merci. Byound validera l’avis avant publication.</p>;
  }

  return (
    <form
      className="mt-8 space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        void fetch(`/api/public/expert-reviews/${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating, body }),
        })
          .then(async (res) => {
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || "Envoi impossible.");
            setDone(true);
          })
          .catch((error) => toast.error(error instanceof Error ? error.message : "Envoi impossible."))
          .finally(() => setBusy(false));
      }}
    >
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            className={`h-11 w-11 rounded-full text-sm font-extrabold ${rating >= value ? "bg-[#F2CF6B] text-[#07080B]" : "bg-white/10 text-white"}`}
          >
            {value}
          </button>
        ))}
      </div>
      <textarea
        className="min-h-32 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none"
        placeholder="Ce qui vous a été utile…"
        value={body}
        maxLength={1200}
        onChange={(event) => setBody(event.target.value)}
      />
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-full rounded-full bg-white text-sm font-extrabold text-[#07080B] disabled:opacity-60"
      >
        {busy ? "Envoi…" : "Envoyer l’avis"}
      </button>
    </form>
  );
}
