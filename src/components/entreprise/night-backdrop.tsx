"use client";

import { useEffect } from "react";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Fond bleu nuit unique : halos sur la fenêtre entière, y compris derrière la sidebar. */
export function NightBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ background: "#101A55" }}
    >
      <div
        className="absolute left-1/2 top-[-18%] h-[78%] w-[92%] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(124, 92, 255, 0.48) 0%, rgba(124, 92, 255, 0.12) 42%, transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-[-28%] left-[-12%] h-[62%] w-[78%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(46, 98, 214, 0.42) 0%, transparent 68%)",
        }}
      />
      <div
        className="absolute right-[-18%] top-[12%] h-[72%] w-[58%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at 70% 40%, rgba(255, 118, 96, 0.32) 0%, transparent 68%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: GRAIN,
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
        }}
      />
    </div>
  );
}

/** Évite un flash blanc : html/body en #101A55 le temps du layout. */
export function EntrepriseNightRoot() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.backgroundColor;
    const prevBody = body.style.backgroundColor;
    html.style.backgroundColor = "#101A55";
    body.style.backgroundColor = "#101A55";
    return () => {
      html.style.backgroundColor = prevHtml;
      body.style.backgroundColor = prevBody;
    };
  }, []);
  return null;
}
