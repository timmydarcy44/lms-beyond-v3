"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  acceptAllConsent,
  defaultDeniedConsent,
  OPEN_COOKIE_SETTINGS_EVENT,
  persistBrowserConsent,
  readBrowserConsent,
  type CookieConsent,
} from "@/lib/legal/cookie-consent";
import { cn } from "@/lib/utils";

type Props = {
  onChange: (consent: CookieConsent) => void;
};

export function CookieConsentBanner({ onChange }: Props) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const existing = readBrowserConsent();
    if (existing) {
      setAnalytics(existing.analytics);
      setMarketing(existing.marketing);
      onChange(existing);
    } else {
      setOpen(true);
    }
    setReady(true);
  }, [onChange]);

  useEffect(() => {
    const onOpen = () => {
      const existing = readBrowserConsent();
      if (existing) {
        setAnalytics(existing.analytics);
        setMarketing(existing.marketing);
      }
      setCustomize(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, []);

  const save = useCallback(
    (consent: CookieConsent) => {
      persistBrowserConsent(consent);
      onChange(consent);
      setAnalytics(consent.analytics);
      setMarketing(consent.marketing);
      setOpen(false);
      setCustomize(false);
    },
    [onChange],
  );

  if (!ready || !open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-consent-title"
        aria-describedby="cookie-consent-desc"
        className="mx-auto max-h-[min(85vh,640px)] max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0F1428] p-4 shadow-2xl sm:p-5"
      >
        <h2 id="cookie-consent-title" className="text-[15px] font-semibold text-white">
          Cookies et confidentialité
        </h2>
        <p id="cookie-consent-desc" className="mt-2 text-[13px] leading-relaxed text-[#C5CBE0]">
          Nous utilisons des cookies nécessaires au fonctionnement du site. Avec votre accord, nous
          mesurons aussi l’audience (Google Tag Manager) et mémorisons l’origine de votre visite
          (campagne). Vous pouvez refuser les cookies non essentiels.{" "}
          <Link href="/cookies" className="underline underline-offset-2 hover:text-white">
            Politique cookies
          </Link>
          {" · "}
          <Link href="/confidentialite" className="underline underline-offset-2 hover:text-white">
            Confidentialité
          </Link>
        </p>

        {customize ? (
          <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <label className="flex items-start gap-3 text-[13px] text-[#C5CBE0]">
              <input type="checkbox" checked disabled className="mt-0.5" />
              <span>
                <span className="font-semibold text-white">Nécessaires</span>
                <span className="block text-[#8F98B8]">
                  Session, sécurité, préférence cookies. Toujours actifs.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-[13px] text-[#C5CBE0]">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
              />
              <span>
                <span className="font-semibold text-white">Mesure d’audience</span>
                <span className="block text-[#8F98B8]">
                  Statistiques de visite via Google Tag Manager.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-[13px] text-[#C5CBE0]">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={marketing}
                onChange={(event) => setMarketing(event.target.checked)}
              />
              <span>
                <span className="font-semibold text-white">Campagnes</span>
                <span className="block text-[#8F98B8]">
                  Mémoriser la source de votre visite (UTM) pour le suivi des inscriptions.
                </span>
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button
            type="button"
            className={cn(
              "h-10 rounded-xl border border-white/15 px-4 text-[13px] font-semibold text-white",
              "hover:bg-white/5",
            )}
            onClick={() => save(defaultDeniedConsent())}
          >
            Tout refuser
          </button>
          {customize ? (
            <button
              type="button"
              className="h-10 rounded-xl border border-white/15 px-4 text-[13px] font-semibold text-white hover:bg-white/5"
              onClick={() =>
                save({
                  v: 1,
                  necessary: true,
                  analytics,
                  marketing,
                  updatedAt: new Date().toISOString(),
                })
              }
            >
              Enregistrer mes choix
            </button>
          ) : (
            <button
              type="button"
              className="h-10 rounded-xl border border-white/15 px-4 text-[13px] font-semibold text-white hover:bg-white/5"
              onClick={() => setCustomize(true)}
            >
              Personnaliser
            </button>
          )}
          <button
            type="button"
            className="h-10 rounded-xl bg-[#6E5BFF] px-4 text-[13px] font-semibold text-white hover:bg-[#7d6dff]"
            onClick={() => save(acceptAllConsent())}
          >
            Tout accepter
          </button>
        </div>
      </div>
    </div>
  );
}
