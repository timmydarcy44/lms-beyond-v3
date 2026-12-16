"use client";

import { useEffect, useId, useState } from "react";
import {
  BYOUND_BUSINESS_QUALIOPI_CERT_HREF,
  BYOUND_BUSINESS_QUALIOPI_FAQ,
  BYOUND_BUSINESS_QUALIOPI_LOGO_SRC,
} from "@/lib/edge-site/byound-business-qualiopi";

export function ByoundDemoQualiopiBanner() {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section aria-labelledby="demo-qualiopi-title" className="bg-white px-5 py-10 sm:px-8 min-[1100px]:px-[120px]">
      <div className="mx-auto max-w-[1200px] rounded-[28px] border border-[#E3E7F0] bg-white px-6 py-8 sm:px-10 min-[1100px]:px-10 min-[1100px]:py-9">
        <div className="grid items-center gap-8 min-[1100px]:grid-cols-[220px_minmax(0,1fr)_220px] min-[1100px]:gap-10">
          <img
            src={BYOUND_BUSINESS_QUALIOPI_LOGO_SRC}
            alt="Qualiopi processus certifié — République française"
            className="h-auto w-full max-w-[220px]"
            width={680}
            height={280}
          />
          <div>
            <h2
              id="demo-qualiopi-title"
              className="text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-[#0B1220] min-[640px]:text-[26px]"
            >
              Une qualité certifiée par l&apos;État.
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#3A4560]">
              Certification délivrée au titre de la catégorie d&apos;actions :{" "}
              <strong className="font-semibold text-[#0B1220]">actions de formation</strong>. Certificat n° 994711-1
              · Certifopac · valable du 04/12/2026 au 03/12/2029.
            </p>
            <p className="mt-3 text-[12.5px] leading-relaxed text-[#6B7385]">
              Déclaration d&apos;activité enregistrée sous le numéro 28140502614 auprès du préfet de la région
              Normandie. Cet enregistrement ne vaut pas agrément de l&apos;État.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <a
              href={BYOUND_BUSINESS_QUALIOPI_CERT_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#152A6E] px-4 text-[14px] font-semibold text-white"
            >
              Voir notre certificat
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#EEF1F6] px-4 text-[14px] font-semibold text-[#3A4560]"
            >
              Qu&apos;est-ce que Qualiopi ?
            </button>
          </div>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-[#0B1220]/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[86vh] w-full max-w-[560px] overflow-y-auto rounded-[24px] bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,.28)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 id={titleId} className="text-[20px] font-extrabold text-[#0B1220]">
                Qualiopi
              </h3>
              <button
                type="button"
                className="rounded-full px-3 py-1 text-sm font-semibold text-[#5B6478] hover:bg-[#F4F6FB]"
                onClick={() => setOpen(false)}
              >
                Fermer
              </button>
            </div>
            <div className="mt-5 space-y-5">
              {BYOUND_BUSINESS_QUALIOPI_FAQ.map((item) => (
                <div key={item.question}>
                  <p className="text-[16px] font-semibold text-[#0B1220]">{item.question}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#3A4560]">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
