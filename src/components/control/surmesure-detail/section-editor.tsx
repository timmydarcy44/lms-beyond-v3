"use client";

import { useState } from "react";
import { MoreHorizontal, Sparkles } from "lucide-react";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { sectionColor } from "@/lib/training-courses/section-colors";
import { CARD, FOCUS } from "./chrome";
import { ChapterAccordion } from "./chapter-accordion";

export function SectionEditor({
  section,
  sectionIndex,
  dayTag,
  onPatch,
  onDuplicate,
  onDelete,
  onImprove,
  improving,
  onReorderChapters,
  onReorderSubs,
  onPatchChapter,
  onDuplicateChapter,
  onRemoveChapter,
  onAddChapter,
  onAddSub,
  onPatchSub,
  onRemoveSub,
}: {
  section: TrainingProgramSection;
  sectionIndex: number;
  dayTag: string;
  onPatch: (patch: Partial<TrainingProgramSection>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onImprove: () => void;
  improving?: boolean;
  onReorderChapters: (activeId: string, overId: string) => void;
  onReorderSubs: (chapterId: string, activeId: string, overId: string) => void;
  onPatchChapter: (chapterId: string, title: string) => void;
  onDuplicateChapter: (chapterId: string) => void;
  onRemoveChapter: (chapterId: string) => void;
  onAddChapter: () => void;
  onAddSub: (chapterId: string) => void;
  onPatchSub: (chapterId: string, subId: string, title: string) => void;
  onRemoveSub: (chapterId: string, subId: string) => void;
}) {
  const color = sectionColor(sectionIndex);
  const [menu, setMenu] = useState(false);
  const [openId, setOpenId] = useState<string | null>(section.chapters[0]?.id ?? null);

  return (
    <section className={CARD}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg text-sm font-extrabold text-[#0A0F1E]"
              style={{ background: color }}
            >
              {sectionIndex + 1}
            </span>
            <p className="text-[11px] font-extrabold tracking-wide text-[#C9C2FF]">{dayTag}</p>
          </div>
          <input
            className={`${FOCUS} mt-2 w-full bg-transparent text-[22px] font-extrabold text-[#EEF0F8]`}
            value={section.title}
            onChange={(e) => onPatch({ title: e.target.value })}
          />
          <input
            className={`${FOCUS} mt-1 w-full bg-transparent text-[13.5px] text-[#8F98B8]`}
            value={section.description ?? ""}
            placeholder="Objectif de la section"
            onChange={(e) => onPatch({ description: e.target.value })}
          />
        </div>
        <div className="relative flex shrink-0 gap-2">
          <button
            type="button"
            disabled={improving}
            onClick={onImprove}
            className={`${FOCUS} inline-flex items-center gap-1 rounded-full border border-[#1E2747] px-3 py-1.5 text-[13px] font-semibold text-[#EEF0F8] disabled:opacity-50`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Améliorer
          </button>
          <button
            type="button"
            className={`${FOCUS} grid h-9 w-9 place-items-center rounded-full border border-[#1E2747]`}
            aria-label="Actions section"
            onClick={() => setMenu((v) => !v)}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menu ? (
            <div className="absolute right-0 top-11 z-20 w-44 rounded-2xl border border-[#1E2747] bg-[#0D1328] p-1 text-[13.5px]">
              <button
                type="button"
                className={`${FOCUS} block w-full rounded-xl px-3 py-2 text-left`}
                onClick={() => {
                  setMenu(false);
                  onDuplicate();
                }}
              >
                Dupliquer
              </button>
              <button
                type="button"
                className={`${FOCUS} block w-full rounded-xl px-3 py-2 text-left text-[#FF8A80]`}
                onClick={() => {
                  setMenu(false);
                  if (window.confirm("Supprimer cette section ?")) onDelete();
                }}
              >
                Supprimer
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        <ChapterAccordion
          chapters={section.chapters}
          sectionIndex={sectionIndex}
          openId={openId}
          onOpen={setOpenId}
          onReorderChapters={onReorderChapters}
          onReorderSubs={onReorderSubs}
          onPatchChapter={onPatchChapter}
          onDuplicate={(ch) => onDuplicateChapter(ch.id)}
          onRemove={onRemoveChapter}
          onAddSub={onAddSub}
          onPatchSub={onPatchSub}
          onRemoveSub={onRemoveSub}
        />
        <button
          type="button"
          className={`${FOCUS} mt-3 text-[13.5px] font-semibold text-[#C9C2FF]`}
          onClick={onAddChapter}
        >
          + Chapitre
        </button>
      </div>
    </section>
  );
}
