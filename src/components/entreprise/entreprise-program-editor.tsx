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

const input =
  "w-full rounded-2xl border border-violet-100 bg-white px-3 py-2.5 text-sm font-medium text-gray-950 outline-none placeholder:text-gray-400 focus:border-violet-500";

export function EntrepriseProgramEditor({
  sections,
  onChange,
}: {
  sections: TrainingProgramSection[];
  onChange: (next: TrainingProgramSection[]) => void;
}) {
  const counts = countProgram(sections);

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500">
        {counts.sections} section{counts.sections > 1 ? "s" : ""} · {counts.chapters} chapitre
        {counts.chapters > 1 ? "s" : ""} · {counts.subchapters} sous-chapitre
        {counts.subchapters > 1 ? "s" : ""}
      </p>

      <div className="space-y-3">
        {sections.map((section, sectionIndex) => (
          <article key={section.id} className="rounded-[22px] border border-violet-100 bg-white p-4">
            <div className="flex items-start gap-2">
              <span className="mt-2 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-600 text-xs font-extrabold text-white">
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
                className="mt-1 rounded-full px-3 py-1 text-xs font-semibold text-rose-600"
                onClick={() => onChange(removeSection(sections, section.id))}
              >
                Supprimer
              </button>
            </div>

            <div className="mt-3 space-y-3 pl-2">
              {section.chapters.map((chapter) => (
                <div key={chapter.id} className="rounded-2xl bg-violet-50/70 p-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-violet-500">Chapitre</p>
                  <div className="flex items-center gap-2">
                    <input
                      className={input}
                      value={chapter.title}
                      onChange={(event) =>
                        onChange(patchChapter(sections, section.id, chapter.id, { title: event.target.value }))
                      }
                      placeholder="Titre du chapitre"
                    />
                    <button
                      type="button"
                      className="shrink-0 text-xs font-semibold text-gray-400"
                      onClick={() => onChange(removeChapter(sections, section.id, chapter.id))}
                    >
                      Enlever
                    </button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {chapter.subchapters.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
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
                          className="shrink-0 text-xs text-gray-400"
                          onClick={() => onChange(removeSubchapter(sections, section.id, chapter.id, sub.id))}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-violet-700"
                    onClick={() => onChange(addSubchapter(sections, section.id, chapter.id))}
                  >
                    + Sous-chapitre
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-sm font-semibold text-violet-700"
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
        className="inline-flex items-center rounded-full border border-violet-200 px-4 py-2 text-sm font-bold text-violet-800"
        onClick={() => onChange(addSection(sections))}
      >
        + Section
      </button>
    </div>
  );
}
