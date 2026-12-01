"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

export type BusinessLeadIntent = "demo" | "conseiller";

const COPY: Record<BusinessLeadIntent, { title: string; besoin: string; message: string }> = {
  demo: {
    title: "Demander une démo",
    besoin: "Demande de démo",
    message: "Je souhaite une démonstration de Byound Business pour nos équipes.",
  },
  conseiller: {
    title: "Parler à un conseiller",
    besoin: "Parler à un conseiller",
    message: "Je souhaite échanger avec un conseiller sur nos besoins de formation.",
  },
};

function readUtms() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get("utm_source") ?? "",
    utm_medium: params.get("utm_medium") ?? "",
    utm_campaign: params.get("utm_campaign") ?? "",
    utm_content: params.get("utm_content") ?? "",
    utm_term: params.get("utm_term") ?? "",
  };
}

export function BusinessLeadModal({
  intent,
  buttonLabel,
  onClose,
  sourcePage = "/business",
}: {
  intent: BusinessLeadIntent;
  buttonLabel: string;
  onClose: () => void;
  sourcePage?: string;
}) {
  const titleId = useId();
  const copy = COPY[intent];
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const html = document.documentElement;
    const previousBody = document.body.style.overflow;
    const previousHtml = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const blockScroll = (event: Event) => {
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", blockScroll, { passive: false });
    window.addEventListener("touchmove", blockScroll, { passive: false });
    return () => {
      document.body.style.overflow = previousBody;
      html.style.overflow = previousHtml;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", blockScroll);
      window.removeEventListener("touchmove", blockScroll);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/55 p-4 sm:items-center" role="presentation">
      <button type="button" className="absolute inset-0" aria-label="Fermer" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-lg rounded-[28px] bg-white p-6 text-[#0B0F1E] shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:p-8"
      >
        <h2 id={titleId} className="text-2xl font-semibold tracking-tight">
          {copy.title}
        </h2>
        <p className="mt-2 text-sm text-[#5C6378]">Un conseiller Byound Business vous recontacte.</p>

        {sent ? (
          <p className="mt-8 text-sm leading-relaxed text-[#0B0F1E]">
            Merci. Votre demande est bien transmise à l’équipe Business.
          </p>
        ) : (
          <form
            className="mt-6 space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setLoading(true);
              setError(null);
              const form = event.currentTarget;
              const data = new FormData(form);
              const utm = readUtms();
              try {
                const res = await fetch("/api/edge-entreprise-lead", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    nom: data.get("nom"),
                    email: data.get("email"),
                    entreprise: data.get("entreprise"),
                    taille: data.get("taille") || "Non précisé",
                    besoin: copy.besoin,
                    message: String(data.get("message") || copy.message),
                    intent,
                    sourcePage,
                    buttonLabel,
                    referrer: document.referrer,
                    ...utm,
                  }),
                });
                if (!res.ok) {
                  const json = (await res.json().catch(() => ({}))) as { error?: string };
                  throw new Error(json.error ?? "Envoi impossible");
                }
                setSent(true);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Envoi impossible");
              } finally {
                setLoading(false);
              }
            }}
          >
            <label className="block text-sm font-medium">
              Nom
              <input name="nom" required className="mt-1 w-full rounded-2xl border border-[#E4E5EC] px-4 py-3 text-sm" />
            </label>
            <label className="block text-sm font-medium">
              Email professionnel
              <input
                name="email"
                type="email"
                required
                className="mt-1 w-full rounded-2xl border border-[#E4E5EC] px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Entreprise
              <input
                name="entreprise"
                required
                className="mt-1 w-full rounded-2xl border border-[#E4E5EC] px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Taille de l’équipe concernée
              <input name="taille" className="mt-1 w-full rounded-2xl border border-[#E4E5EC] px-4 py-3 text-sm" />
            </label>
            <label className="block text-sm font-medium">
              Message
              <textarea
                name="message"
                rows={3}
                defaultValue={copy.message}
                className="mt-1 w-full rounded-2xl border border-[#E4E5EC] px-4 py-3 text-sm"
              />
            </label>
            {error ? <p className="text-sm text-[#C2456E]">{error}</p> : null}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-12 items-center rounded-full bg-[#0B0F1E] px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? "Envoi…" : "Envoyer"}
              </button>
              <button type="button" onClick={onClose} className="inline-flex min-h-12 items-center px-3 text-sm font-semibold">
                Annuler
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function BusinessLeadButtons({
  variant = "dark",
  intents = ["demo", "conseiller"],
  sourcePage = "/business",
}: {
  variant?: "dark" | "light" | "violet";
  intents?: BusinessLeadIntent[];
  sourcePage?: string;
}) {
  const [open, setOpen] = useState<BusinessLeadIntent | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const primary =
    variant === "dark"
      ? "inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
      : variant === "violet"
        ? "inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
        : "inline-flex min-h-12 items-center rounded-full bg-[#0B0F1E] px-5 text-sm font-semibold text-white";
  const secondary =
    variant === "light"
      ? "inline-flex min-h-12 items-center rounded-full border border-[#0B0F1E]/15 px-5 text-sm font-semibold text-[#0B0F1E]"
      : "inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/10";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {intents.includes("demo") ? (
          <button type="button" className={primary} onClick={() => setOpen("demo")}>
            Demander une démo
          </button>
        ) : null}
        {intents.includes("conseiller") ? (
          <button
            type="button"
            className={intents.includes("demo") ? secondary : primary}
            onClick={() => setOpen("conseiller")}
          >
            Parler à un conseiller
          </button>
        ) : null}
      </div>
      {open ? (
        <BusinessLeadModal
          intent={open}
          buttonLabel={open === "demo" ? "Demander une démo" : "Parler à un conseiller"}
          onClose={close}
          sourcePage={sourcePage}
        />
      ) : null}
    </>
  );
}
