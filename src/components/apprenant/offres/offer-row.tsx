"use client";

import type { KeyboardEvent, MouseEvent } from "react";
import Link from "next/link";
import { ChevronDown, Star } from "lucide-react";
import { MatchRing } from "@/components/apprenant/offres/match-ring";
import { OfferSkillsPanel } from "@/components/apprenant/offres/offer-skills-panel";
import { SkillSegmentBar } from "@/components/apprenant/offres/skill-segment-bar";
import type { LearnerOfferDto } from "@/lib/offres/offer-match-display";
import { cn } from "@/lib/utils";

function metaLine(offer: LearnerOfferDto) {
  return [
    offer.companyLabel,
    offer.contractType,
    offer.duration,
    offer.city,
    offer.cursus ? `Cursus ${offer.cursus}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

function Criteria({ offer, className }: { offer: LearnerOfferDto; className?: string }) {
  return (
    <div className={cn("w-[120px] shrink-0 text-[12px] leading-tight", className)}>
      <p className={offer.same_city ? "font-semibold text-[#6BE39B]" : "text-[#8F98B8]"}>
        {offer.same_city ? "✓ Même ville" : "– Même ville"}
      </p>
      <p className={offer.cursus_compatible ? "font-semibold text-[#6BE39B]" : "text-[#8F98B8]"}>
        {offer.cursus_compatible ? "✓ Cursus" : "– Cursus"}
      </p>
    </div>
  );
}

export function OfferRow({
  offer,
  open,
  onToggle,
  onSave,
}: {
  offer: LearnerOfferDto;
  open: boolean;
  onToggle: () => void;
  onSave: (saved: boolean) => void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("a, button, input, select, textarea")) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle();
    }
  };

  const stop = (event: MouseEvent) => event.stopPropagation();

  return (
    <article
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-expanded={open}
      className={cn(
        "rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
        open ? "border border-[#2C3566] bg-[#0F1428]" : "border border-transparent",
      )}
    >
      <div
        className="flex min-h-[72px] cursor-pointer items-center gap-3 px-3 py-2 md:gap-4 md:px-4"
        onClick={onToggle}
      >
        <MatchRing percent={offer.match} size={58} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={offer.href}
              onClick={stop}
              className="truncate text-[16.5px] font-extrabold leading-tight text-[#F2F4FA] hover:underline"
            >
              {offer.title}
            </Link>
            {offer.isNew ? (
              <span className="rounded-full bg-[#3D7BFF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Nouveau
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 hidden truncate text-[12px] text-[#8F98B8] md:block">{metaLine(offer)}</p>
          <div className="mt-1.5 hidden md:block min-[1100px]:hidden">
            <p className="text-[12px] font-semibold text-[#F2F4FA]">
              {offer.skills_have}/{offer.skills_total} compétences
            </p>
            <SkillSegmentBar have={offer.skills_have} total={offer.skills_total} className="mt-1" />
          </div>
        </div>
        <div className="hidden w-[190px] shrink-0 min-[1100px]:block">
          <p className="text-[12px] font-semibold text-[#F2F4FA]">
            {offer.skills_have}/{offer.skills_total} compétences
          </p>
          <SkillSegmentBar have={offer.skills_have} total={offer.skills_total} className="mt-1" />
        </div>
        <Criteria offer={offer} className="hidden min-[1100px]:block" />
        <button
          type="button"
          aria-label={offer.saved ? "Retirer des sauvegardées" : "Sauvegarder l’offre"}
          aria-pressed={offer.saved}
          onClick={(event) => {
            stop(event);
            onSave(!offer.saved);
          }}
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8F98B8] transition hover:text-[#F2CF6B] md:inline-flex"
        >
          <Star className={cn("h-4 w-4", offer.saved && "fill-[#F2CF6B] text-[#F2CF6B]")} />
        </button>
        <Link
          href={offer.applyHref}
          onClick={stop}
          className={cn(
            "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-bold",
            open ? "bg-[#6E5BFF] text-white" : "bg-[#1C2443] text-[#F2F4FA]",
          )}
        >
          Postuler
        </Link>
        <button
          type="button"
          aria-label={open ? "Fermer le détail" : "Ouvrir le détail"}
          onClick={(event) => {
            stop(event);
            onToggle();
          }}
          className="hidden h-8 w-8 shrink-0 items-center justify-center text-[#8F98B8] md:inline-flex"
        >
          <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
        </button>
      </div>
      {open ? (
        <div>
          <div className="space-y-3 px-4 pb-1 md:hidden">
            <p className="truncate text-[12px] text-[#8F98B8]">{metaLine(offer)}</p>
            <div>
              <p className="text-[12px] font-semibold text-[#F2F4FA]">
                {offer.skills_have}/{offer.skills_total} compétences
              </p>
              <SkillSegmentBar have={offer.skills_have} total={offer.skills_total} className="mt-1" />
            </div>
            <Criteria offer={offer} className="w-auto" />
            <button
              type="button"
              onClick={() => onSave(!offer.saved)}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#8F98B8]"
            >
              <Star className={cn("h-4 w-4", offer.saved && "fill-[#F2CF6B] text-[#F2CF6B]")} />
              {offer.saved ? "Sauvegardée" : "Sauvegarder"}
            </button>
          </div>
          <OfferSkillsPanel offer={offer} />
        </div>
      ) : null}
    </article>
  );
}
