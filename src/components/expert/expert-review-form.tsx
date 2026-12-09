"use client";

import { useState } from "react";
import { toast } from "sonner";

const PURPLE_GLOW = "rgba(123, 97, 255, 0.45)";

export function ExpertReviewForm({
  token,
  clientName,
  missionLabel,
  alreadyDone,
}: {
  token: string;
  clientName: string;
  missionLabel: string;
  alreadyDone?: boolean;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(Boolean(alreadyDone));

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-8" style={{ background: "#0A0618", color: "#F7F5FF" }}>
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full blur-3xl" style={{ background: PURPLE_GLOW, opacity: 0.55 }} />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full blur-3xl" style={{ background: "rgba(236, 72, 153, 0.28)" }} />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl" style={{ background: "rgba(99, 102, 241, 0.18)" }} />

      <div className="relative mx-auto flex min-h-[88vh] max-w-md flex-col justify-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B7A9D9]">Byound</p>
        <h1 className="mt-3 text-[40px] font-extrabold leading-[1.05] tracking-[-0.05em]">Votre avis</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#B7A9D9]">
          {clientName}
          {missionLabel ? ` · ${missionLabel}` : ""}
        </p>

        {done ? (
          <div
            className="mt-10 rounded-[28px] px-6 py-8"
            style={{ background: "rgba(28, 18, 52, 0.72)", border: "1px solid rgba(167, 139, 250, 0.28)" }}
          >
            <p className="text-2xl font-extrabold tracking-[-0.04em]">Merci</p>
            <p className="mt-2 text-sm leading-relaxed text-[#B7A9D9]">
              {alreadyDone && !busy
                ? "Votre avis a bien été transmis."
                : "Byound relit chaque avis avant publication sur la fiche formateur."}
            </p>
          </div>
        ) : (
          <form
            className="mt-10 space-y-6 rounded-[28px] px-6 py-7"
            style={{ background: "rgba(28, 18, 52, 0.72)", border: "1px solid rgba(167, 139, 250, 0.28)" }}
            onSubmit={(event) => {
              event.preventDefault();
              if (rating < 1) {
                toast.error("Choisissez une note.");
                return;
              }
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
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7A9D9]">Note</p>
              <div className="mt-3 flex gap-2" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = (hover || rating) >= value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-label={`${value} sur 5`}
                      onMouseEnter={() => setHover(value)}
                      onClick={() => setRating(value)}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl transition"
                      style={{
                        background: active ? "#7B61FF" : "rgba(255,255,255,0.06)",
                        color: active ? "#FFFFFF" : "#B7A9D9",
                        boxShadow: active ? "0 0 24px rgba(123, 97, 255, 0.45)" : "none",
                      }}
                    >
                      ★
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B7A9D9]">Commentaire</p>
              <textarea
                className="mt-3 min-h-32 w-full resize-none rounded-2xl px-4 py-3 text-sm outline-none"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(167, 139, 250, 0.28)", color: "#F7F5FF" }}
                placeholder="Ce qui vous a vraiment servi…"
                value={body}
                maxLength={1200}
                onChange={(event) => setBody(event.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-14 w-full rounded-xl bg-white text-[15px] font-extrabold text-[#111111] disabled:opacity-60"
            >
              {busy ? "Envoi…" : "Envoyer"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
