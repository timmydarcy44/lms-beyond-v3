import { arrayMove } from "@dnd-kit/sortable";
import {
  createId,
  type TrainingProgramChapter,
  type TrainingProgramSection,
} from "@/lib/training-courses/cms-types";

export function countProgram(sections: TrainingProgramSection[]) {
  const chapters = sections.reduce((n, s) => n + s.chapters.length, 0);
  const subchapters = sections.reduce(
    (n, s) => n + s.chapters.reduce((m, c) => m + c.subchapters.length, 0),
    0,
  );
  return { sections: sections.length, chapters, subchapters };
}

export function addSection(sections: TrainingProgramSection[]): TrainingProgramSection[] {
  return [
    ...sections,
    { id: createId(), title: "Nouvelle section", description: "", chapters: [] },
  ];
}

export function duplicateSection(
  sections: TrainingProgramSection[],
  section: TrainingProgramSection,
): TrainingProgramSection[] {
  return [
    ...sections,
    {
      ...section,
      id: createId(),
      title: `${section.title} (copie)`,
      chapters: section.chapters.map((ch) => ({
        ...ch,
        id: createId(),
        subchapters: ch.subchapters.map((sub) => ({ ...sub, id: createId() })),
      })),
    },
  ];
}

export function removeSection(
  sections: TrainingProgramSection[],
  sectionId: string,
): TrainingProgramSection[] {
  return sections.filter((s) => s.id !== sectionId);
}

export function reorderSections(
  sections: TrainingProgramSection[],
  activeId: string,
  overId: string,
): TrainingProgramSection[] {
  const oldIndex = sections.findIndex((s) => s.id === activeId);
  const newIndex = sections.findIndex((s) => s.id === overId);
  if (oldIndex < 0 || newIndex < 0) return sections;
  return arrayMove(sections, oldIndex, newIndex);
}

export function patchSection(
  sections: TrainingProgramSection[],
  sectionId: string,
  patch: Partial<TrainingProgramSection>,
): TrainingProgramSection[] {
  return sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s));
}

export function addChapter(
  sections: TrainingProgramSection[],
  sectionId: string,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? { ...s, chapters: [...s.chapters, { id: createId(), title: "Nouveau chapitre", subchapters: [] }] }
      : s,
  );
}

export function duplicateChapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapter: TrainingProgramChapter,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? {
          ...s,
          chapters: [
            ...s.chapters,
            {
              ...chapter,
              id: createId(),
              title: `${chapter.title} (copie)`,
              subchapters: chapter.subchapters.map((sub) => ({ ...sub, id: createId() })),
            },
          ],
        }
      : s,
  );
}

export function removeChapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId ? { ...s, chapters: s.chapters.filter((ch) => ch.id !== chapterId) } : s,
  );
}

export function reorderChapters(
  sections: TrainingProgramSection[],
  sectionId: string,
  activeId: string,
  overId: string,
): TrainingProgramSection[] {
  return sections.map((s) => {
    if (s.id !== sectionId) return s;
    const oldIndex = s.chapters.findIndex((ch) => ch.id === activeId);
    const newIndex = s.chapters.findIndex((ch) => ch.id === overId);
    if (oldIndex < 0 || newIndex < 0) return s;
    return { ...s, chapters: arrayMove(s.chapters, oldIndex, newIndex) };
  });
}

export function patchChapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
  patch: Partial<TrainingProgramChapter>,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? { ...s, chapters: s.chapters.map((ch) => (ch.id === chapterId ? { ...ch, ...patch } : ch)) }
      : s,
  );
}

export function addSubchapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? {
          ...s,
          chapters: s.chapters.map((ch) =>
            ch.id === chapterId
              ? {
                  ...ch,
                  subchapters: [...ch.subchapters, { id: createId(), title: "Nouveau sous-chapitre" }],
                }
              : ch,
          ),
        }
      : s,
  );
}

export function patchSubchapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
  subId: string,
  title: string,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? {
          ...s,
          chapters: s.chapters.map((ch) =>
            ch.id === chapterId
              ? {
                  ...ch,
                  subchapters: ch.subchapters.map((sub) => (sub.id === subId ? { ...sub, title } : sub)),
                }
              : ch,
          ),
        }
      : s,
  );
}

export function removeSubchapter(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
  subId: string,
): TrainingProgramSection[] {
  return sections.map((s) =>
    s.id === sectionId
      ? {
          ...s,
          chapters: s.chapters.map((ch) =>
            ch.id === chapterId
              ? { ...ch, subchapters: ch.subchapters.filter((sub) => sub.id !== subId) }
              : ch,
          ),
        }
      : s,
  );
}

export function reorderSubchapters(
  sections: TrainingProgramSection[],
  sectionId: string,
  chapterId: string,
  activeId: string,
  overId: string,
): TrainingProgramSection[] {
  return sections.map((s) => {
    if (s.id !== sectionId) return s;
    return {
      ...s,
      chapters: s.chapters.map((ch) => {
        if (ch.id !== chapterId) return ch;
        const oldIndex = ch.subchapters.findIndex((sub) => sub.id === activeId);
        const newIndex = ch.subchapters.findIndex((sub) => sub.id === overId);
        if (oldIndex < 0 || newIndex < 0) return ch;
        return { ...ch, subchapters: arrayMove(ch.subchapters, oldIndex, newIndex) };
      }),
    };
  });
}
