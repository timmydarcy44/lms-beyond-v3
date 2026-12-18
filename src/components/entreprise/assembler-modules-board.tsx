"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Info, Loader2, Pencil, X } from "lucide-react";
import type { SurmesureCollaborator } from "@/components/entreprise/surmesure-request-form";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { moduleCoverStyle } from "@/lib/entreprise/module-cover-gradient";
import {
  computeEstimate,
  formatEurHt,
  type EstimateModule,
  type EstimateResult,
  type PriceUnit,
} from "@/lib/entreprise/parcours-estimate";
import { cn } from "@/lib/utils";

export type AssemblerModule = {
  id: string;
  title: string;
  domain: string;
  duration: string;
  hours: number | null;
  level: 1 | 2 | 3 | null;
  objectives: string[];
  coverUrl: string | null;
  price: number | null;
  unit: PriceUnit | null;
  outcome: string;
};

export type AssemblerPerson = SurmesureCollaborator & { department?: string | null };

function allowMotion() {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.getAttribute("data-neuro") === "on") return false;
  return true;
}

function personName(person: AssemblerPerson) {
  return [person.first_name, person.last_name].filter(Boolean).join(" ").trim() || "Collaborateur";
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "·";
}

function priceLabel(price: number | null, unit: PriceUnit | null) {
  if (price == null || unit == null) return "Sur devis";
  const amount = formatEurHt(price);
  if (unit === "participant") return `${amount} / pers.`;
  if (unit === "groupe") return `${amount} groupe`;
  return `${amount} forfait`;
}

function LevelBars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex items-end gap-[3px]" aria-hidden>
      {[6, 10, 14].map((h, i) => (
        <span
          key={h}
          className="w-[5px] rounded-sm bg-white"
          style={{ height: h, opacity: i < level ? 1 : 0.35 }}
        />
      ))}
    </span>
  );
}

function useAnimatedTotal(value: number | null) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value == null) {
      setShown(null);
      return;
    }
    if (!allowMotion() || shown == null) {
      setShown(value);
      return;
    }
    const from = shown;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 300);
      setShown(from + (value - from) * t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setShown(value);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- animate from last shown
  }, [value]);
  return shown;
}

function ModuleCard({
  item,
  added,
  onToggle,
}: {
  item: AssemblerModule;
  added: boolean;
  onToggle: () => void;
}) {
  const [brokenCover, setBrokenCover] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const tooltipId = `obj-${item.id}`;
  const hasObjectives = item.objectives.length > 0;
  const extra = Math.max(0, item.objectives.length - 3);
  const cover = item.coverUrl && !brokenCover ? item.coverUrl : null;

  return (
    <article
      tabIndex={0}
      aria-describedby={hasObjectives ? tooltipId : undefined}
      onFocus={() => hasObjectives && setOverlay(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOverlay(false);
      }}
      className={cn(
        "group relative overflow-hidden rounded-[22px] border bg-white outline-none transition duration-200",
        "focus-visible:ring-2 focus-visible:ring-[#6E4BFF] focus-visible:ring-offset-2",
        "hover:-translate-y-[3px] hover:shadow-[0_18px_40px_rgba(27,42,107,.15)]",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        added ? "border-[2px] border-[#14A06B]" : "border-[#E6E8F0]",
      )}
    >
      <div className="relative h-[130px] min-[760px]:h-[150px]">
        <div className="absolute inset-0" style={moduleCoverStyle(item.id, item.domain)} />
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(max-width: 760px) 100vw, (max-width: 1400px) 50vw, 33vw"
            className="object-cover"
            loading="lazy"
            unoptimized
            onError={() => setBrokenCover(true)}
          />
        ) : null}
        {cover ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/30 to-transparent" />
        ) : null}
        <div className="absolute left-3 top-3 flex max-w-[70%] items-center">
          {item.level ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2 py-1 text-[12px] font-extrabold text-white backdrop-blur-[6px]"
              aria-label={`Niveau ${item.level} sur 3`}
            >
              <LevelBars level={item.level} />
              Niveau {item.level}
            </span>
          ) : null}
        </div>
        {item.domain ? (
          <span className="absolute right-3 top-3 max-w-[42%] truncate rounded-full bg-white/18 px-2 py-1 text-[12px] font-extrabold text-white backdrop-blur-[6px]">
            {item.domain}
          </span>
        ) : null}
        {hasObjectives ? (
          <button
            type="button"
            className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm min-[760px]:opacity-0 min-[760px]:group-focus-within:opacity-100 min-[760px]:group-hover:opacity-100"
            aria-label="Objectifs pédagogiques"
            onClick={() => setOverlay((open) => !open)}
          >
            <Info className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {hasObjectives ? (
        <div
          id={tooltipId}
          role="tooltip"
          className={cn(
            "absolute inset-x-0 top-0 z-10 flex flex-col bg-[linear-gradient(#12163F,#1B1F5A)] px-4 py-3 text-white",
            "bottom-[66px] opacity-0 pointer-events-none",
            "delay-[120ms] duration-150 group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto",
            overlay && "opacity-100 pointer-events-auto delay-0",
            "max-[759px]:opacity-0 max-[759px]:pointer-events-none max-[759px]:group-hover:opacity-0",
            overlay && "max-[759px]:opacity-100 max-[759px]:pointer-events-auto",
            "motion-reduce:delay-0 motion-reduce:duration-0",
            "[:root[data-neuro=on]_&]:delay-0 [:root[data-neuro=on]_&]:duration-0",
          )}
        >
          <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#B9A8FF]">Objectifs pédagogiques</p>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-5">
            {item.objectives.slice(0, 3).map((line) => (
              <li key={line} className="flex gap-2">
                <span className="text-[#B9A8FF]">✓</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
          {extra ? <p className="mt-1 text-[12px] text-white/70">+ {extra} autres</p> : null}
          {item.outcome ? <p className="mt-auto pt-2 text-[12px] text-white/65">{item.outcome}</p> : null}
        </div>
      ) : null}

      <div className="relative z-20 bg-white px-4 pb-4 pt-3.5">
        <h2 className="line-clamp-2 text-[15px] font-extrabold leading-5 text-[#0B1220]">{item.title}</h2>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[13px] text-[#5B6478]">
            {item.duration ? `${item.duration} · ` : null}
            <span className="text-[14px] font-bold text-[#0B1220]">{priceLabel(item.price, item.unit)}</span>
          </p>
          <button
            type="button"
            onClick={onToggle}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full px-3 text-[13px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6E4BFF]",
              added ? "bg-[#E8F7EF] text-[#14A06B]" : "bg-[#0B1220] text-white",
            )}
          >
            {added ? "✓ Ajouté" : "+ Ajouter"}
          </button>
        </div>
      </div>
    </article>
  );
}

function SortableStep({
  id,
  index,
  title,
  meta,
  price,
  onRemove,
}: {
  id: string;
  index: number;
  title: string;
  meta: string;
  price: string;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("group/step flex items-start gap-2 rounded-2xl bg-white/10 px-2 py-2", isDragging && "opacity-70")}
    >
      <button
        type="button"
        className="mt-0.5 cursor-grab text-white/70 outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label="Réordonner"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold">{title}</p>
        <p className="text-[11px] text-white/70">{meta}</p>
      </div>
      <span className="shrink-0 text-[12px] font-bold">{price}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Retirer"
        className="text-white/80 opacity-0 outline-none group-hover/step:opacity-100 focus-visible:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
}

function RecapBody({
  title,
  estimate,
  displayTotal,
  steps,
  modulesById,
  participantIds,
  people,
  missing,
  busy,
  onRemove,
  onReorder,
  onOpenPeople,
  onSend,
}: {
  title: string;
  estimate: EstimateResult;
  displayTotal: number | null;
  steps: AssemblerModule[];
  modulesById: Map<string, AssemblerModule>;
  participantIds: string[];
  people: AssemblerPerson[];
  missing: string[];
  busy: boolean;
  onRemove: (id: string) => void;
  onReorder: (ids: string[]) => void;
  onOpenPeople: () => void;
  onSend: () => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const selected = people.filter((person) => participantIds.includes(person.id));
  const extraPeople = Math.max(0, selected.length - 3);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = steps.map((item) => item.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(ids, oldIndex, newIndex));
  };

  return (
    <>
      <p className="text-[11px] font-extrabold tracking-[0.16em] text-white/80">Votre parcours · estimation</p>
      <p className="mt-3 text-[44px] font-extrabold leading-none tracking-[-1.5px]" aria-live="polite">
        {steps.length === 0
          ? "—"
          : estimate.allQuote
            ? "Sur devis"
            : formatEurHt(displayTotal ?? estimate.totalHt ?? 0)}
        {steps.length > 0 && !estimate.allQuote ? (
          <span className="ml-1 text-[16px] font-bold align-top">HT</span>
        ) : null}
      </p>
      {estimate.perParticipant != null ? (
        <p className="mt-2 text-[13px] text-white/80">soit {formatEurHt(estimate.perParticipant)} par participant</p>
      ) : null}
      {estimate.hasQuoteItems && !estimate.allQuote ? (
        <p className="mt-1 text-[12px] text-white/75">+ éléments sur devis</p>
      ) : null}

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          [String(estimate.moduleCount), "modules"],
          [estimate.totalHours != null ? `${estimate.totalHours} h` : "—", "au total"],
          [String(participantIds.length), "participants"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-white/12 px-2 py-2 text-center">
            <p className="text-[16px] font-extrabold">{value}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">{label}</p>
          </div>
        ))}
      </div>

      {steps.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-white/10 px-3 py-4 text-sm text-white/80">Ajoutez un premier module</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={steps.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            <ol className="mt-5 space-y-2">
              {estimate.lines.map((line, index) => {
                const mod = modulesById.get(line.moduleId);
                const meta = [
                  line.level ? `Niveau ${line.level}` : null,
                  line.durationLabel || null,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <SortableStep
                    key={line.moduleId}
                    id={line.moduleId}
                    index={index}
                    title={mod?.title ?? line.title}
                    meta={meta}
                    price={line.lineTotal == null ? "Sur devis" : formatEurHt(line.price ?? 0)}
                    onRemove={() => onRemove(line.moduleId)}
                  />
                );
              })}
            </ol>
          </SortableContext>
        </DndContext>
      )}

      <div className="mt-5 rounded-2xl bg-white/10 px-3 py-3">
        {selected.length === 0 ? (
          <button type="button" onClick={onOpenPeople} className="text-[13px] font-bold underline-offset-2 hover:underline">
            Choisir les participants
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {selected.slice(0, 3).map((person) => (
                <span
                  key={person.id}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4B2FD6] bg-white text-[10px] font-extrabold text-[#4B2FD6]"
                >
                  {initials(personName(person))}
                </span>
              ))}
              {extraPeople ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4B2FD6] bg-[#2E1C9E] text-[10px] font-bold">
                  +{extraPeople}
                </span>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold">
                {selected.length} participant{selected.length > 1 ? "s" : ""}
              </p>
              <p className="text-[11px] text-white/75">Personne n’est prévenu à ce stade</p>
            </div>
            <button type="button" onClick={onOpenPeople} className="text-[12px] font-bold underline">
              Modifier
            </button>
          </div>
        )}
      </div>

      {missing.length ? (
        <p className="mt-3 text-[12px] text-white/80">Il manque : {missing.join(", ")}.</p>
      ) : null}

      <button
        type="button"
        disabled={busy || missing.length > 0}
        onClick={onSend}
        className="mt-4 inline-flex h-[50px] w-full items-center justify-center rounded-full bg-white text-[14px] font-extrabold text-[#2E1C9E] disabled:opacity-40"
      >
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Envoyer la demande à Byound →
      </button>
      <p className="mt-3 text-[11px] leading-4 text-white/70">
        Estimation indicative. Le tarif définitif figure dans la proposition de Byound. Prise en charge OPCO possible.
      </p>
      <span className="sr-only">{title}</span>
    </>
  );
}

export function AssemblerModulesBoard({
  collaborators = [],
}: {
  collaborators?: AssemblerPerson[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const niveau = searchParams.get("niveau") ?? "";
  const theme = searchParams.get("theme") ?? "";

  const [modules, setModules] = useState<AssemblerModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [sequence, setSequence] = useState<string[]>([]);
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [preferredDate, setPreferredDate] = useState("");
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState("");
  const [peopleTeam, setPeopleTeam] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let ignore = false;
    void fetch("/api/dashboard/entreprise/formations/byound-modules")
      .then(async (res) => {
        const json = (await res.json()) as { modules?: AssemblerModule[]; error?: string };
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        if (!ignore) setModules(json.modules ?? []);
      })
      .catch((e) => {
        if (!ignore) setError(e instanceof Error ? e.message : "Chargement impossible");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value) params.delete(key);
    else params.set(key, value);
    const next = params.toString();
    router.replace(next ? `?${next}` : "?", { scroll: false });
  };

  const themes = useMemo(() => {
    const set = new Set(modules.map((item) => item.domain).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, "fr"));
  }, [modules]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const level = niveau === "1" || niveau === "2" || niveau === "3" ? Number(niveau) : null;
    return modules.filter((item) => {
      if (level && item.level !== level) return false;
      if (theme && item.domain !== theme) return false;
      if (needle && !item.title.toLowerCase().includes(needle) && !item.domain.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [modules, q, niveau, theme]);

  const byId = useMemo(() => new Map(modules.map((item) => [item.id, item])), [modules]);
  const steps = sequence.map((id) => byId.get(id)).filter(Boolean) as AssemblerModule[];
  const estimateInput: EstimateModule[] = steps.map((item) => ({
    id: item.id,
    title: item.title,
    level: item.level,
    durationLabel: item.duration,
    hours: item.hours,
    price: item.price,
    unit: item.unit,
  }));
  const estimate = computeEstimate({ modules: estimateInput, participantCount: participantIds.length });
  const displayTotal = useAnimatedTotal(estimate.totalHt);

  const missing: string[] = [];
  if (title.trim().length < 3) missing.push("le nom du parcours");
  if (steps.length < 1) missing.push("au moins un module");
  if (participantIds.length < 1) missing.push("au moins un participant");

  const teams = useMemo(() => {
    const set = new Set(collaborators.map((person) => String(person.department ?? "").trim()).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, "fr"));
  }, [collaborators]);

  const visiblePeople = collaborators.filter((person) => {
    if (peopleTeam && String(person.department ?? "") !== peopleTeam) return false;
    const needle = peopleQuery.trim().toLowerCase();
    if (!needle) return true;
    return personName(person).toLowerCase().includes(needle) || String(person.job_title ?? "").toLowerCase().includes(needle);
  });

  const toggleModule = (id: string) => {
    setSequence((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const submit = async () => {
    if (missing.length) return;
    setBusy(true);
    setError(null);
    try {
      const objectives = [...new Set(steps.flatMap((item) => item.objectives))].slice(0, 12);
      const res = await fetch("/api/dashboard/entreprise/formations/surmesure-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          request_kind: "parcours_modules",
          module_ids: steps.map((item) => item.id),
          duration: steps.map((item) => item.duration).filter(Boolean).join(" + ") || "Parcours",
          domain: steps[0]?.domain,
          objectives: objectives.length ? objectives : ["Parcours composé de modules Byound."],
          brief: "Parcours assemblé à partir de modules Byound. Pas d’assignation LMS par l’entreprise.",
          participant_ids: participantIds,
          preferred_date: preferredDate,
          estimate: {
            computed_at: new Date().toISOString(),
            total_ht: estimate.totalHt,
            per_participant: estimate.perParticipant,
            all_quote: estimate.allQuote,
            has_quote_items: estimate.hasQuoteItems,
            participant_count: participantIds.length,
            modules: estimate.lines.map((line) => ({
              id: line.moduleId,
              title: line.title,
              level: line.level,
              duration: line.durationLabel,
              price: line.price,
              unit: line.unit,
              line_total: line.lineTotal,
            })),
          },
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Envoi impossible.");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-[28px] border border-[#E6E8F0] bg-white p-8">
        <p className="text-lg font-extrabold text-[#0B1220]">Demande de parcours envoyée à Byound.</p>
        <p className="mt-2 text-sm text-[#5B6478]">
          Les participants sont notés sur le dossier. Personne n’est inscrit dans le LMS à ce stade.
        </p>
        <Link
          href="/dashboard/entreprise/formations/suivi"
          className="mt-6 inline-flex rounded-full bg-[#0B1220] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Voir le suivi
        </Link>
      </div>
    );
  }

  const recapProps = {
    title,
    estimate,
    displayTotal,
    steps,
    modulesById: byId,
    participantIds,
    people: collaborators,
    missing,
    busy,
    onRemove: (id: string) => setSequence((current) => current.filter((item) => item !== id)),
    onReorder: setSequence,
    onOpenPeople: () => setPeopleOpen(true),
    onSend: () => void submit(),
  };

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[#5B6478]">
            <Link href="/dashboard/entreprise/formations/demander-surmesure" className="hover:text-[#0B1220]">
              Créer et demander
            </Link>
            <span className="mx-1.5">›</span>
            Assembler des modules
          </p>
          <div className="mt-2 flex items-center gap-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex. Parcours management de proximité"
              className="w-full bg-transparent text-[32px] font-extrabold leading-tight tracking-[-1px] text-[#0B1220] outline-none placeholder:text-[#C5C9D6]"
              aria-label="Nom du parcours"
            />
            <Pencil className="h-5 w-5 shrink-0 text-[#9AA0B8]" aria-hidden />
          </div>
        </div>
        <label className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-[#E6E8F0] bg-white px-4 text-[13px] font-semibold text-[#0B1220]">
          Date souhaitée
          <input
            type="date"
            value={preferredDate}
            onChange={(event) => setPreferredDate(event.target.value)}
            className="bg-transparent text-[#5B6478] outline-none"
          />
        </label>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div>
          <div className="flex flex-col gap-3">
            <input
              value={q}
              onChange={(event) => setParam("q", event.target.value)}
              placeholder="Rechercher un module"
              className="h-11 w-full rounded-full border border-[#E6E8F0] bg-white px-4 text-sm outline-none focus:border-[#6E4BFF]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full bg-[#E9EBF2] p-[5px]">
                {(["", "1", "2", "3"] as const).map((value) => (
                  <button
                    key={value || "all"}
                    type="button"
                    onClick={() => setParam("niveau", value)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[13px] font-bold",
                      niveau === value ? "bg-white text-[#0B1220] shadow-[0_2px_8px_rgba(11,18,32,.1)]" : "text-[#5B6478]",
                    )}
                  >
                    {value ? `Niveau ${value}` : "Tous niveaux"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setParam("theme", "")}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[13px] font-bold",
                  !theme ? "bg-[#0B1220] text-white" : "bg-white text-[#5B6478] border border-[#E6E8F0]",
                )}
              >
                Toutes thématiques
              </button>
              {themes.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setParam("theme", name === theme ? "" : name)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[13px] font-bold",
                    theme === name ? "bg-[#0B1220] text-white" : "bg-white text-[#5B6478] border border-[#E6E8F0]",
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="mt-5 grid gap-4 min-[760px]:grid-cols-2 min-[1400px]:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-[22px] border border-[#E6E8F0] bg-white">
                  <div className="h-[150px] animate-pulse bg-[#E9EBF2]" />
                  <div className="space-y-2 p-4">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#E9EBF2]" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-[#E9EBF2]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-8">
              <button
                type="button"
                onClick={() => router.replace("?", { scroll: false })}
                className="rounded-full bg-[#0B1220] px-5 py-2.5 text-sm font-bold text-white"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 min-[760px]:grid-cols-2 min-[1400px]:grid-cols-3">
              {filtered.map((item) => (
                <ModuleCard
                  key={item.id}
                  item={item}
                  added={sequence.includes(item.id)}
                  onToggle={() => toggleModule(item.id)}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-6 overflow-hidden rounded-[28px] bg-[linear-gradient(165deg,#6E4BFF,#4B2FD6_55%,#2E1C9E)] p-5 text-white shadow-[0_18px_40px_rgba(46,28,158,.25)]">
            <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#A08BFF]/50 blur-2xl" />
            <div className="relative">
              <RecapBody {...recapProps} />
            </div>
          </div>
        </aside>
      </div>

      <div className="xl:hidden sticky bottom-3 z-30 flex items-center justify-between gap-3 rounded-[22px] bg-[linear-gradient(165deg,#6E4BFF,#4B2FD6)] px-4 py-3 text-white shadow-[0_12px_30px_rgba(46,28,158,.3)]">
        <div>
          <p className="text-[18px] font-extrabold">
            {steps.length === 0 ? "—" : estimate.allQuote ? "Sur devis" : formatEurHt(estimate.totalHt ?? 0)}
          </p>
          <p className="text-[12px] text-white/80">{estimate.moduleCount} module{estimate.moduleCount > 1 ? "s" : ""}</p>
        </div>
        <button
          type="button"
          onClick={() => setRecapOpen(true)}
          className="rounded-full bg-white px-4 py-2 text-[13px] font-extrabold text-[#2E1C9E]"
        >
          Voir et envoyer
        </button>
      </div>

      <Sheet open={recapOpen} onOpenChange={setRecapOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-[28px] border-0 bg-[linear-gradient(165deg,#6E4BFF,#2E1C9E)] p-5 text-white">
          <SheetHeader>
            <SheetTitle className="text-white">Votre parcours</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <RecapBody {...recapProps} />
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={peopleOpen} onOpenChange={setPeopleOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Participants</SheetTitle>
          </SheetHeader>
          <p className="mt-2 text-sm text-[#5B6478]">Personne n’est prévenu à ce stade. Byound s’occupe de l’inscription.</p>
          <input
            value={peopleQuery}
            onChange={(event) => setPeopleQuery(event.target.value)}
            placeholder="Rechercher"
            className="mt-4 h-11 w-full rounded-full border border-[#E6E8F0] px-4 text-sm outline-none"
          />
          {teams.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPeopleTeam("")}
                className={cn("rounded-full px-3 py-1 text-xs font-bold", !peopleTeam ? "bg-[#0B1220] text-white" : "bg-[#E9EBF2]")}
              >
                Toutes les équipes
              </button>
              {teams.map((team) => (
                <button
                  key={team}
                  type="button"
                  onClick={() => setPeopleTeam(team === peopleTeam ? "" : team)}
                  className={cn("rounded-full px-3 py-1 text-xs font-bold", peopleTeam === team ? "bg-[#0B1220] text-white" : "bg-[#E9EBF2]")}
                >
                  {team}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="mt-3 text-xs font-bold text-[#6E4BFF]"
            onClick={() =>
              setParticipantIds((current) =>
                current.length === visiblePeople.length ? [] : visiblePeople.map((person) => person.id),
              )
            }
          >
            {participantIds.length === visiblePeople.length ? "Tout désélectionner" : "Tout sélectionner"}
          </button>
          <ul className="mt-3 space-y-2">
            {visiblePeople.map((person) => {
              const checked = participantIds.includes(person.id);
              const role = String(person.job_title ?? "").trim();
              return (
                <li key={person.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5",
                      checked ? "border-[#6E4BFF]" : "border-[#E6E8F0]",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setParticipantIds((current) =>
                          current.includes(person.id) ? current.filter((id) => id !== person.id) : [...current, person.id],
                        )
                      }
                    />
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9EBF2] text-[11px] font-extrabold">
                      {initials(personName(person))}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{personName(person)}</span>
                      {role ? <span className="block text-xs font-semibold uppercase tracking-wide text-[#5B6478]">{role}</span> : null}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  );
}
