"use client";

import { GitCompare, GitFork, Map, Pyramid, RefreshCw, Waypoints, X } from "lucide-react";

export type SchemaPickerKind = "timeline" | "flow" | "cycle" | "pyramid" | "compare" | "mindmap";

const CARDS: Array<{
  id: SchemaPickerKind;
  kicker: string;
  title: string;
  description: string;
  gradient: string;
  icon: typeof Pyramid;
}> = [
  {
    id: "pyramid",
    kicker: "Structure",
    title: "En pyramide",
    description: "Du plus large au plus essentiel, en niveaux.",
    gradient: "from-[#1e1b4b] via-[#6d28d9] to-[#c4b5fd]",
    icon: Pyramid,
  },
  {
    id: "flow",
    kicker: "Process",
    title: "En process",
    description: "Les étapes dans l’ordre où on les fait.",
    gradient: "from-[#0f172a] via-[#1d4ed8] to-[#93c5fd]",
    icon: GitFork,
  },
  {
    id: "mindmap",
    kicker: "Carte",
    title: "En map",
    description: "Une carte mentale des idées du sous-chapitre.",
    gradient: "from-[#3b0764] via-[#db2777] to-[#f9a8d4]",
    icon: Map,
  },
  {
    id: "timeline",
    kicker: "Frise",
    title: "En frise",
    description: "Une progression dans le temps, du début à la fin.",
    gradient: "from-[#134e4a] via-[#0d9488] to-[#5eead4]",
    icon: Waypoints,
  },
  {
    id: "cycle",
    kicker: "Boucle",
    title: "En cycle",
    description: "Une boucle : la dernière étape ramène à la première.",
    gradient: "from-[#7c2d12] via-[#ea580c] to-[#fdba74]",
    icon: RefreshCw,
  },
  {
    id: "compare",
    kicker: "Deux pôles",
    title: "En comparaison",
    description: "Ce que le texte oppose ou rapproche, face à face.",
    gradient: "from-[#0f172a] via-[#0e7490] to-[#67e8f9]",
    icon: GitCompare,
  },
];

export function SchemaKindModal({
  open,
  onClose,
  onSelect,
  disabled,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (kind: SchemaPickerKind) => void;
  disabled?: boolean;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[240] flex items-center justify-center px-4 py-8">
      <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schema-kind-title"
        className="relative z-[241] max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-white/10 bg-[#0c0d16] p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="schema-kind-title" className="text-xl font-extrabold tracking-tight text-white">
              Quel schéma ?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">
              Choisissez la forme : pyramide, process, map, frise, cycle ou comparaison.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(card.id)}
                className={`min-h-[158px] rounded-2xl bg-gradient-to-br p-4 text-left shadow-lg transition hover:scale-[1.015] hover:brightness-110 disabled:opacity-50 ${card.gradient}`}
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black/25 text-white">
                  <Icon className="h-4 w-4" />
                </span>
                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                  {card.kicker}
                </p>
                <p className="mt-1 text-lg font-extrabold text-white">{card.title}</p>
                <p className="mt-1 text-xs leading-5 text-white/75">{card.description}</p>
                <p className="mt-3 text-[11px] font-semibold text-white/80">Cliquer pour lancer →</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
