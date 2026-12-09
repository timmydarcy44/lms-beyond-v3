"use client";

import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import {
  addChapter,
  addSection,
  addSubchapter,
  countProgram,
  patchChapter,
  patchSection,
  patchSubchapter,
  removeChapter,
  removeSection,
  removeSubchapter,
} from "@/lib/training-courses/program-mutations";
import {
  EXPERT_DAY_RATE_EUR,
  durationLabelFromDays,
  indicativeDaysFromProgram,
  priceFromDays,
} from "@/lib/expert/proposal-program";

const input =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#7C83FF]";

export function ProposalProgramEditor({
  sections,
  onChange,
}: {
  sections: TrainingProgramSection[];
  onChange: (next: TrainingProgramSection[]) => void;
}) {
  const days = indicativeDaysFromProgram(sections);
  const counts = countProgram(sections);
  const price = priceFromDays(days);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
        <p className="text-sm font-extrabold text-white">
          {durationLabelFromDays(days)} · {price.toLocaleString("fr-FR")} € HT
        </p>
        <p className="mt-1 text-xs text-white/50">
          {EXPERT_DAY_RATE_EUR.toLocaleString("fr-FR")} € HT / jour · 1 à 5 journées selon le volume
          ({counts.sections} sections · {counts.chapters} chapitres · {counts.subchapters} sous-chapitres)
        </p>
      </div>

      <div className="space-y-3">
        {sections.map((section, sectionIndex) => (
          <article key={section.id} className="rounded-[24px] border border-white/10 bg-[#10173a]/70 p-4">
            <div className="flex items-start gap-2">
              <span className="mt-2 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#7C83FF] text-xs font-extrabold text-[#070b1f]">
                {sectionIndex + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  className={input}
                  value={section.title}
                  onChange={(event) => onChange(patchSection(sections, section.id, { title: event.target.value }))}
                  placeholder="Titre de la section"
                />
                <input
                  className={input}
                  value={section.description ?? ""}
                  onChange={(event) =>
                    onChange(patchSection(sections, section.id, { description: event.target.value }))
                  }
                  placeholder="Objectif de la section (optionnel)"
                />
              </div>
              <button
                type="button"
                className="mt-1 rounded-full px-3 py-1 text-xs font-semibold text-[#FF8A80]"
                onClick={() => onChange(removeSection(sections, section.id))}
              >
                Supprimer
              </button>
            </div>

            <div className="mt-3 space-y-3 pl-2">
              {section.chapters.map((chapter) => (
                <div key={chapter.id} className="rounded-2xl bg-white/[0.04] p-3">
                  <div className="flex items-center gap-2">
                    <input
                      className={input}
                      value={chapter.title}
                      onChange={(event) =>
                        onChange(patchChapter(sections, section.id, chapter.id, { title: event.target.value }))
                      }
                      placeholder="Chapitre"
                    />
                    <button
                      type="button"
                      className="shrink-0 text-xs font-semibold text-white/45"
                      onClick={() => onChange(removeChapter(sections, section.id, chapter.id))}
                    >
                      Enlever
                    </button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {chapter.subchapters.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C83FF]" />
                        <input
                          className={input}
                          value={sub.title}
                          onChange={(event) =>
                            onChange(patchSubchapter(sections, section.id, chapter.id, sub.id, event.target.value))
                          }
                          placeholder="Sous-chapitre"
                        />
                        <button
                          type="button"
                          className="shrink-0 text-xs text-white/45"
                          onClick={() => onChange(removeSubchapter(sections, section.id, chapter.id, sub.id))}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-[#A9AEFF]"
                    onClick={() => onChange(addSubchapter(sections, section.id, chapter.id))}
                  >
                    + Sous-chapitre
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-sm font-semibold text-[#A9AEFF]"
                onClick={() => onChange(addChapter(sections, section.id))}
              >
                + Chapitre
              </button>
            </div>
          </article>
        ))}
      </div>

      <button
        type="button"
        className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#07080B]"
        onClick={() => onChange(addSection(sections))}
      >
        + Section
      </button>
    </div>
  );
}
