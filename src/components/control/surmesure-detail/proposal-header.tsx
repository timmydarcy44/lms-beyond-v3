"use client";

import { useState } from "react";
import { Download, Eye, MoreHorizontal } from "lucide-react";
import { formatPriceHt } from "@/lib/training-courses/proposal-view";
import { parseFormationDuration } from "@/lib/training-courses/surmesure-planning";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { FOCUS } from "./chrome";

export function ProposalHeader({
  organizationName,
  course,
  sectionsCount,
  chaptersCount,
  chip,
  primaryLabel,
  onPrimary,
  onPreview,
  onPdf,
  onUpdateProposal,
  onEditFiche,
  onRegenerate,
  onPresentation,
  onDuplicate,
  regenerating,
  kindLabel = "Sur-mesure",
  hideProposalActions = false,
  preferredDateLabel = null,
}: {
  organizationName: string;
  course: SurMesureCourse;
  sectionsCount: number;
  chaptersCount: number;
  chip: { label: string; tone: "green" | "amber" | "muted" };
  primaryLabel: string;
  onPrimary: () => void;
  onPreview: () => void;
  onPdf: () => void;
  onUpdateProposal: () => void;
  onEditFiche: () => void;
  onRegenerate: () => void;
  onPresentation: () => void;
  onDuplicate: () => void;
  regenerating?: boolean;
  kindLabel?: string;
  hideProposalActions?: boolean;
  preferredDateLabel?: string | null;
}) {
  const [menu, setMenu] = useState(false);
  const duration = course.duration ? parseFormationDuration(course.duration) : null;
  const durationValue = duration
    ? `${duration.days} jour${duration.days > 1 ? "s" : ""} · ${
        Number.isInteger(duration.hours) ? duration.hours : duration.hours
      } h`
    : "—";
  const chipClass =
    chip.tone === "green"
      ? "bg-[#163228] text-[#6BE39B]"
      : chip.tone === "amber"
        ? "bg-[#2A2208] text-[#F2CF6B]"
        : "bg-[#1A2038] text-[#8F98B8]";
  const shortTitle =
    course.title.length > 48 ? `${course.title.slice(0, 46)}…` : course.title;

  return (
    <header className="space-y-4">
      <p className="text-[13px] text-[#8F98B8]">
        {organizationName} · {kindLabel} · {shortTitle}
      </p>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-[12.5px] font-semibold ${chipClass}`}>
              {chip.label}
            </span>
            <span className="rounded-full bg-[#1A1448] px-3 py-1 text-[12.5px] font-semibold text-[#C9C2FF]">
              {kindLabel}
            </span>
          </div>
          <h1 className="mt-3 max-w-4xl text-[30px] font-extrabold leading-[1.1] tracking-[-0.6px] text-[#EEF0F8]">
            {course.title}
          </h1>
          {course.short_description ? (
            <p className="mt-2 max-w-3xl text-[14.5px] leading-snug text-[#8F98B8] line-clamp-2">
              {course.short_description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          <button
            type="button"
            onClick={onPreview}
            className={`${FOCUS} inline-flex items-center gap-1.5 rounded-full border border-[#2A3358] px-4 py-2 text-[13.5px] font-semibold text-[#EEF0F8]`}
          >
            <Eye className="h-4 w-4" /> Aperçu client
          </button>
          <button
            type="button"
            onClick={onPdf}
            className={`${FOCUS} inline-flex items-center gap-1.5 rounded-full border border-[#2A3358] px-4 py-2 text-[13.5px] font-semibold text-[#EEF0F8]`}
          >
            <Download className="h-4 w-4" /> PDF
          </button>
          <div className="relative">
            <button
              type="button"
              className={`${FOCUS} grid h-10 w-10 place-items-center rounded-full border border-[#2A3358]`}
              aria-label="Plus d’actions"
              onClick={() => setMenu((v) => !v)}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menu ? (
              <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-[#1E2747] bg-[#0D1328] p-1 text-[13.5px] shadow-xl">
                {hideProposalActions ? null : (
                <MenuItem
                  label="Mettre à jour la proposition"
                  onClick={() => {
                    setMenu(false);
                    onUpdateProposal();
                  }}
                />
                )}
                <MenuItem
                  label="Modifier la fiche"
                  onClick={() => {
                    setMenu(false);
                    onEditFiche();
                  }}
                />
                <MenuItem
                  label={regenerating ? "Régénération…" : "Régénérer la structure"}
                  onClick={() => {
                    setMenu(false);
                    if (
                      window.confirm(
                        "Régénérer écrase le programme actuel. Continuer ?",
                      )
                    ) {
                      onRegenerate();
                    }
                  }}
                />
                <MenuItem
                  label="Présentation"
                  onClick={() => {
                    setMenu(false);
                    onPresentation();
                  }}
                />
                <MenuItem
                  label="Dupliquer"
                  onClick={() => {
                    setMenu(false);
                    onDuplicate();
                  }}
                />
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onPrimary}
            className={`${FOCUS} rounded-full bg-[#6E5BFF] px-5 py-2.5 text-[14px] font-extrabold text-white shadow-[0_8px_24px_rgba(110,91,255,0.35)] hover:bg-[#7C6CFF]`}
          >
            {primaryLabel} →
          </button>
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[#1E2747] pt-4 text-[13.5px]">
        <Fact label="Durée" value={durationValue} />
        <Fact label="Niveau" value={course.level?.trim() || "—"} />
        <Fact label="Domaine" value={course.domain?.trim() || "—"} />
        <Fact
          label="Programme"
          value={`${sectionsCount} section${sectionsCount > 1 ? "s" : ""} · ${chaptersCount} chapitre${chaptersCount > 1 ? "s" : ""}`}
        />
        <Fact
          label="Tarif intra"
          value={course.intra_price != null ? `${formatPriceHt(course.intra_price)} HT` : "—"}
        />
        {preferredDateLabel ? <Fact label="Date RH (indicative)" value={preferredDateLabel} /> : null}
      </dl>
    </header>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[120px] border-l border-[#1E2747] pl-4 first:border-l-0 first:pl-0">
      <dt className="text-[12px] text-[#8F98B8]">{label}</dt>
      <dd className="mt-0.5 font-extrabold text-[#EEF0F8]">{value}</dd>
    </div>
  );
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={`${FOCUS} block w-full rounded-xl px-3 py-2 text-left`} onClick={onClick}>
      {label}
    </button>
  );
}
