"use client";

import { Inter } from "next/font/google";
import { useState } from "react";
import {
  BYOUND_BUSINESS_QUALIOPI_CERT_HREF,
  BYOUND_BUSINESS_QUALIOPI_FAQ,
  BYOUND_BUSINESS_QUALIOPI_LOGO_SRC,
} from "@/lib/edge-site/byound-business-qualiopi";

const inter = Inter({ subsets: ["latin"], display: "swap" });

const INK = "#0A1430";
const MUTED = "#3A4560";
const HAIR = "#D9DEE7";
const LABEL = "#3A5BA8";

export function ByoundBusinessQualiopiSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="byound-qualiopi-title"
      className={`${inter.className} bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24`}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-12 lg:flex-row lg:gap-[88px]">
        <div className="w-full shrink-0 lg:w-[420px]">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: LABEL }}
          >
            QUALIOPI
          </p>
          <h2
            id="byound-qualiopi-title"
            className="mt-3 text-[32px] font-bold leading-[1.12] tracking-[-0.03em] sm:text-[44px]"
            style={{ color: INK }}
          >
            Une qualité certifiée par l&apos;État.
          </h2>
          <div
            className="mt-8 overflow-hidden rounded-[18px] border bg-white p-6 sm:p-8"
            style={{ borderColor: HAIR }}
          >
            {/* Logo officiel Certifopac, fond clair : aucune retouche. */}
            <img
              src={BYOUND_BUSINESS_QUALIOPI_LOGO_SRC}
              alt="Qualiopi processus certifié — République française"
              className="mx-auto h-auto w-full max-w-[340px]"
              width={680}
              height={280}
            />
          </div>
          <p className="mt-5 text-[13px] leading-relaxed" style={{ color: MUTED }}>
            La certification qualité a été délivrée au titre de la catégorie d&apos;actions suivante :{" "}
            <strong className="font-semibold" style={{ color: INK }}>
              ACTIONS DE FORMATION
            </strong>
          </p>
          <p className="mt-3 text-[13px] leading-relaxed" style={{ color: MUTED }}>
            Certificat n° 994711-1 · Certifopac
            <br />
            Valable du 04/12/2026 au 03/12/2029
          </p>
          <p className="mt-8 text-[12px] leading-relaxed text-[#6B7385]">
            Déclaration d&apos;activité enregistrée sous le numéro 28140502614 auprès du préfet de la
            région Normandie. Cet enregistrement ne vaut pas agrément de l&apos;État.
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <div style={{ borderTop: `1px solid ${HAIR}` }}>
            {BYOUND_BUSINESS_QUALIOPI_FAQ.map((item, index) => {
              const expanded = open === index;
              return (
                <div key={item.question} style={{ borderBottom: `1px solid ${HAIR}` }}>
                  <h3>
                    <button
                      type="button"
                      className="flex w-full items-start justify-between gap-4 py-5 text-left text-[20px] font-semibold leading-snug"
                      style={{ color: INK }}
                      aria-expanded={expanded}
                      onClick={() => setOpen(expanded ? null : index)}
                    >
                      <span>{item.question}</span>
                      <span className="mt-1 shrink-0 text-[18px] font-normal text-[#8A93AE]" aria-hidden>
                        {expanded ? "−" : "+"}
                      </span>
                    </button>
                  </h3>
                  {expanded ? (
                    <p className="pb-5 pr-8 text-[16px] leading-relaxed" style={{ color: MUTED }}>
                      {item.answer}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
          <a
            href={BYOUND_BUSINESS_QUALIOPI_CERT_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex rounded-full px-6 py-3 text-[15px] font-semibold text-white"
            style={{ backgroundColor: INK }}
          >
            Voir notre certificat
          </a>
        </div>
      </div>
    </section>
  );
}
