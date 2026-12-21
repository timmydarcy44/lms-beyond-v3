"use client";

import { useState, type FormEvent } from "react";
import { BookOpen, FlaskConical, ListOrdered, Sparkles, Theater, UserRound, X } from "lucide-react";
import {
  styleNeedsLearnerPrompt,
  type RephraseStyleId,
} from "@/lib/ai/rephrase-styles";

type Card = {
  id: RephraseStyleId;
  kicker: string;
  title: string;
  description: string;
  gradient: string;
  icon: typeof BookOpen;
  promptLabel?: string;
  promptPlaceholder?: string;
};

const CARDS: Card[] = [
  {
    id: "examples",
    kicker: "Exemples",
    title: "Avec des exemples",
    description: "Cas concrets et analogies pour ancrer chaque idée.",
    gradient: "from-[#1e1b4b] via-[#4338ca] to-[#7c3aed]",
    icon: BookOpen,
  },
  {
    id: "scientific",
    kicker: "Recherche",
    title: "Données et exemples scientifiques",
    description: "Mécanismes, études, raisonnements. Sans inventer de chiffres.",
    gradient: "from-[#0f172a] via-[#0e7490] to-[#67e8f9]",
    icon: FlaskConical,
  },
  {
    id: "child",
    kicker: "ELI5",
    title: "Enfant (5 ans)",
    description: "Phrases très simples, mots du quotidien, comme à un enfant.",
    gradient: "from-[#4c0519] via-[#be123c] to-[#fb7185]",
    icon: UserRound,
  },
  {
    id: "custom",
    kicker: "Sur mesure",
    title: "Sur mesure",
    description: "Vous saisissez vos consignes : ton, public, thématique, longueur…",
    gradient: "from-[#3b0764] via-[#7c3aed] to-[#c4b5fd]",
    icon: Sparkles,
    promptLabel: "Vos consignes",
    promptPlaceholder: "ex. avec le football, plus court, comme un coach…",
  },
  {
    id: "scenario",
    kicker: "Concret",
    title: "Mise en situation",
    description: "Un scénario vécu pour rendre le passage actionnable.",
    gradient: "from-[#134e4a] via-[#0d9488] to-[#5eead4]",
    icon: Theater,
  },
  {
    id: "structured",
    kicker: "Mémo",
    title: "En 5 points",
    description: "L’essentiel en listes courtes, facile à retenir.",
    gradient: "from-[#7c2d12] via-[#ea580c] to-[#fdba74]",
    icon: ListOrdered,
  },
];

export function ReformulateStyleModal({
  open,
  title = "Choisissez un style",
  lead = "Chaque mode applique une voix différente. Sur mesure, c’est vous qui écrivez le prompt.",
  onClose,
  onSelect,
  disabled,
}: {
  open: boolean;
  title?: string;
  lead?: string;
  onClose: () => void;
  onSelect: (style: RephraseStyleId, learnerPrompt?: string) => void;
  disabled?: boolean;
}) {
  const [promptFor, setPromptFor] = useState<RephraseStyleId | null>(null);
  const [prompt, setPrompt] = useState("");

  if (!open) return null;

  const promptCard = CARDS.find((card) => card.id === promptFor);

  const pick = (card: Card) => {
    if (disabled) return;
    if (styleNeedsLearnerPrompt(card.id)) {
      setPromptFor(card.id);
      setPrompt("");
      return;
    }
    onSelect(card.id);
  };

  const submitPrompt = (event: FormEvent) => {
    event.preventDefault();
    if (!promptFor || !prompt.trim()) return;
    onSelect(promptFor, prompt.trim());
    setPromptFor(null);
    setPrompt("");
  };

  return (
    <div className="fixed inset-0 z-[240] flex items-center justify-center px-4 py-8">
      <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reformulate-style-title"
        className="relative z-[241] max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-white/10 bg-[#0c0d16] p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="reformulate-style-title" className="text-xl font-extrabold tracking-tight text-white">
              {title}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">{lead}</p>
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

        {promptCard ? (
          <form onSubmit={submitPrompt} className="space-y-4">
            <button
              type="button"
              onClick={() => setPromptFor(null)}
              className="text-xs font-semibold text-white/50 hover:text-white"
            >
              ← Retour aux cartes
            </button>
            <p className="text-lg font-extrabold text-white">{promptCard.title}</p>
            <label className="grid gap-2 text-sm">
              <span className="font-semibold text-white/80">{promptCard.promptLabel}</span>
              <textarea
                autoFocus
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder={promptCard.promptPlaceholder}
                rows={3}
                className="resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder:text-white/30 focus:border-violet-400"
              />
            </label>
            <button
              type="submit"
              disabled={disabled || !prompt.trim()}
              className="inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black disabled:opacity-40"
            >
              Lancer
            </button>
          </form>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(card)}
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
        )}
        <p className="mt-4 text-center text-[11px] text-white/35">Sélectionnez une carte ou Sur mesure.</p>
      </div>
    </div>
  );
}
