"use client";

import { useState } from "react";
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
import { ChevronDown, Copy, GripVertical, Trash2 } from "lucide-react";
import type { TrainingProgramChapter } from "@/lib/training-courses/cms-types";
import { sectionColor } from "@/lib/training-courses/section-colors";
import { FOCUS, INNER } from "./chrome";

function SubRow({
  id,
  title,
  color,
  onChange,
  onRemove,
  onEnter,
}: {
  id: string;
  title: string;
  color: string;
  onChange: (title: string) => void;
  onRemove: () => void;
  onEnter: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="group flex items-center gap-2 py-1"
    >
      <button
        type="button"
        className={`${FOCUS} cursor-grab text-[#8F98B8] opacity-0 group-hover:opacity-100`}
        aria-label="Réordonner le sous-chapitre"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      {editing ? (
        <input
          autoFocus
          className={`${FOCUS} min-w-0 flex-1 rounded-lg border border-[#6E5BFF] bg-[#0D1328] px-2 py-1 text-[13.5px] text-[#EEF0F8]`}
          value={title}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              setEditing(false);
              onEnter();
            }
            if (e.key === "Escape") setEditing(false);
          }}
        />
      ) : (
        <button
          type="button"
          className={`${FOCUS} min-w-0 flex-1 rounded-lg px-1 py-0.5 text-left text-[13.5px] text-[#EEF0F8] hover:bg-[#111831]`}
          onClick={() => setEditing(true)}
        >
          {title || "Sans titre"}
        </button>
      )}
      <button
        type="button"
        className={`${FOCUS} text-[#8F98B8] opacity-0 group-hover:opacity-100`}
        aria-label="Supprimer le sous-chapitre"
        onClick={onRemove}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ChapterAccordion({
  chapters,
  sectionIndex,
  openId,
  onOpen,
  onReorderChapters,
  onReorderSubs,
  onPatchChapter,
  onDuplicate,
  onRemove,
  onAddSub,
  onPatchSub,
  onRemoveSub,
}: {
  chapters: TrainingProgramChapter[];
  sectionIndex: number;
  openId: string | null;
  onOpen: (id: string | null) => void;
  onReorderChapters: (activeId: string, overId: string) => void;
  onReorderSubs: (chapterId: string, activeId: string, overId: string) => void;
  onPatchChapter: (chapterId: string, title: string) => void;
  onDuplicate: (chapter: TrainingProgramChapter) => void;
  onRemove: (chapterId: string) => void;
  onAddSub: (chapterId: string) => void;
  onPatchSub: (chapterId: string, subId: string, title: string) => void;
  onRemoveSub: (chapterId: string, subId: string) => void;
}) {
  const color = sectionColor(sectionIndex);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    if (event.over && event.active.id !== event.over.id) {
      onReorderChapters(String(event.active.id), String(event.over.id));
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={chapters.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {chapters.map((chapter, index) => (
            <ChapterRow
              key={chapter.id}
              chapter={chapter}
              index={index}
              sectionIndex={sectionIndex}
              color={color}
              open={openId === chapter.id}
              onToggle={() => onOpen(openId === chapter.id ? null : chapter.id)}
              onPatchChapter={onPatchChapter}
              onDuplicate={onDuplicate}
              onRemove={onRemove}
              onAddSub={onAddSub}
              onPatchSub={onPatchSub}
              onRemoveSub={onRemoveSub}
              onReorderSubs={onReorderSubs}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function ChapterRow({
  chapter,
  index,
  sectionIndex,
  color,
  open,
  onToggle,
  onPatchChapter,
  onDuplicate,
  onRemove,
  onAddSub,
  onPatchSub,
  onRemoveSub,
  onReorderSubs,
}: {
  chapter: TrainingProgramChapter;
  index: number;
  sectionIndex: number;
  color: string;
  open: boolean;
  onToggle: () => void;
  onPatchChapter: (chapterId: string, title: string) => void;
  onDuplicate: (chapter: TrainingProgramChapter) => void;
  onRemove: (chapterId: string) => void;
  onAddSub: (chapterId: string) => void;
  onPatchSub: (chapterId: string, subId: string, title: string) => void;
  onRemoveSub: (chapterId: string, subId: string) => void;
  onReorderSubs: (chapterId: string, activeId: string, overId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: chapter.id });
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const num = `${sectionIndex + 1}.${index + 1}`;

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${INNER} p-3`}
    >
      <div className="flex items-center gap-2">
        <button type="button" className={`${FOCUS} cursor-grab text-[#8F98B8]`} aria-label="Réordonner" {...attributes} {...listeners}>
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="w-8 text-[12px] font-extrabold" style={{ color }}>
          {num}
        </span>
        <input
          className={`${FOCUS} min-w-0 flex-1 bg-transparent text-[14px] font-bold text-[#EEF0F8]`}
          value={chapter.title}
          onChange={(e) => onPatchChapter(chapter.id, e.target.value)}
        />
        <span className="hidden text-[12px] text-[#8F98B8] sm:inline">
          {chapter.subchapters.length} sous-chapitres
        </span>
        <button type="button" className={FOCUS} aria-label="Dupliquer" onClick={() => onDuplicate(chapter)}>
          <Copy className="h-3.5 w-3.5 text-[#8F98B8]" />
        </button>
        <button type="button" className={FOCUS} aria-label="Supprimer" onClick={() => onRemove(chapter.id)}>
          <Trash2 className="h-3.5 w-3.5 text-[#8F98B8]" />
        </button>
        <button type="button" className={FOCUS} aria-expanded={open} onClick={onToggle}>
          <ChevronDown className={`h-4 w-4 text-[#8F98B8] transition ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open ? (
        <div className="mt-2 pl-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(event) => {
              if (event.over && event.active.id !== event.over.id) {
                onReorderSubs(chapter.id, String(event.active.id), String(event.over.id));
              }
            }}
          >
            <SortableContext
              items={chapter.subchapters.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {chapter.subchapters.map((sub) => (
                <SubRow
                  key={sub.id}
                  id={sub.id}
                  title={sub.title}
                  color={color}
                  onChange={(title) => onPatchSub(chapter.id, sub.id, title)}
                  onRemove={() => onRemoveSub(chapter.id, sub.id)}
                  onEnter={() => onAddSub(chapter.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
          <button
            type="button"
            className={`${FOCUS} mt-1 text-[13px] font-semibold text-[#C9C2FF]`}
            onClick={() => onAddSub(chapter.id)}
          >
            + Sous-chapitre
          </button>
        </div>
      ) : null}
    </article>
  );
}
