"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Sparkles } from "lucide-react";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { countProgram } from "@/lib/training-courses/program-mutations";
import { sectionColor } from "@/lib/training-courses/section-colors";
import { CARD, FOCUS } from "./chrome";

function Row({
  section,
  index,
  selected,
  onSelect,
}: {
  section: TrainingProgramSection;
  index: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  const counts = countProgram([section]);
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-2 rounded-2xl p-2.5 ${FOCUS} ${
        selected ? "bg-[#1A1448]" : "hover:bg-[#0D1328]"
      } ${isDragging ? "opacity-70" : ""}`}
    >
      <button
        type="button"
        className={`${FOCUS} mt-1 cursor-grab text-[#8F98B8]`}
        aria-label="Réordonner la section"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <button type="button" onClick={onSelect} className={`${FOCUS} min-w-0 flex-1 text-left`}>
        <span className="flex items-start gap-2">
          <span
            className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px] font-extrabold text-[#0A0F1E]"
            style={{ background: sectionColor(index) }}
          >
            {index + 1}
          </span>
          <span>
            <span className="block text-[13.5px] font-semibold text-[#EEF0F8]">{section.title}</span>
            <span className="mt-0.5 block text-[12px] text-[#8F98B8]">
              {counts.chapters} chapitres · {counts.subchapters} sous-chapitres
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}

export function ProgramOutline({
  sections,
  selectedId,
  onSelect,
  onReorder,
  onAddSection,
  onAi,
  aiGenerating,
}: {
  sections: TrainingProgramSection[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  onAddSection: () => void;
  onAi: () => void;
  aiGenerating?: boolean;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    if (event.over && event.active.id !== event.over.id) {
      onReorder(String(event.active.id), String(event.over.id));
    }
  }

  return (
    <aside className={CARD}>
      <h2 className="text-[16px] font-extrabold">Sections</h2>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div className="mt-3 space-y-1">
            {sections.map((section, index) => (
              <Row
                key={section.id}
                section={section}
                index={index}
                selected={section.id === selectedId}
                onSelect={() => onSelect(section.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onAddSection}
          className={`${FOCUS} rounded-full bg-[#0D1328] px-3 py-1.5 text-[13px] font-semibold text-[#EEF0F8]`}
        >
          + Section
        </button>
        <button
          type="button"
          onClick={onAi}
          disabled={aiGenerating}
          className={`${FOCUS} inline-flex items-center gap-1 rounded-full bg-[#6E5BFF] px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50`}
        >
          <Sparkles className="h-3.5 w-3.5" /> Byound AI
        </button>
      </div>
    </aside>
  );
}
