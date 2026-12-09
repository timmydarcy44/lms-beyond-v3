"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { PublicExpertRequestForm } from "@/components/expert/public-expert-request-form";

export function PublicExpertCta({
  slug,
  firstName,
  formations,
}: {
  slug: string;
  firstName: string;
  formations: Array<{ id: string; title: string }>;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (window.location.hash === "#demande") setOpen(true);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <div id="demande" className="rounded-[28px] bg-white p-6 text-[#070C1C] shadow-[0_18px_50px_rgba(12,8,40,0.28)]">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#6B5CFF]">
        Faire intervenir {firstName || "cet expert"}
      </p>
      <p className="mt-2 text-lg font-extrabold leading-snug tracking-[-0.03em]">
        Une formation pour vos équipes, adaptée à vos enjeux
      </p>
      {open ? (
        <div className="mt-5">
          <PublicExpertRequestForm slug={slug} firstName={firstName} formations={formations} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-5 w-full rounded-full bg-[#0B1024] px-5 py-3.5 text-sm font-extrabold text-white"
        >
          Demander une intervention
        </button>
      )}
      <ul className="mt-5 space-y-2 text-[13px] text-[#3A3F4D]">
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DBE7A]" />
          Réponse sous 48 h
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DBE7A]" />
          Devis et facture établis par Byound
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DBE7A]" />
          Finançable par votre OPCO
        </li>
      </ul>
    </div>
  );
}
