"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  EMPTY_SURMESURE_DRAFT,
  type SurMesureDraft,
} from "@/lib/training-courses/surmesure-ui";
import { EntrepriseProgramEditor } from "@/components/entreprise/entreprise-program-editor";
import { SurmesurePreconCards } from "@/components/entreprise/surmesure-precon-cards";
import type { SectorPlay } from "@/lib/training-courses/sector-plays";
import { sentenceCaseTitle } from "@/lib/copy/sentence-case";
import { createId, type TrainingProgramSection } from "@/lib/training-courses/cms-types";
import type { SurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";
import { COLLABORATORS_SILENT_NOTICE } from "@/lib/formation-dossier/preferred-date";
import { cn } from "@/lib/utils";

export type SurmesureCollaborator = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  job_title: string | null;
};

function collaboratorName(person: SurmesureCollaborator) {
  return [person.first_name, person.last_name].filter(Boolean).join(" ").trim() || person.email || "Collaborateur";
}

const field =
  "w-full rounded-2xl border border-violet-100 bg-white px-4 py-3 text-[15px] font-medium text-gray-950 outline-none placeholder:text-gray-400 focus:border-violet-500";

function ListField({
  label,
  addLabel,
  items,
  onChange,
  placeholder,
}: {
  label: string;
  addLabel: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const rows = items.length ? items : [""];
  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold text-gray-900">{label}</span>
      <div className="space-y-2">
        {rows.map((item, index) => (
          <div key={`${label}-${index}`} className="flex items-start gap-2">
            <input
              className={field}
              value={item}
              placeholder={placeholder}
              onChange={(event) => {
                const next = [...rows];
                next[index] = event.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 disabled:opacity-30"
              disabled={rows.length <= 1}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              aria-label="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-800"
        onClick={() => onChange([...rows, ""])}
      >
        <Plus className="h-3.5 w-3.5" />
        {addLabel}
      </button>
    </div>
  );
}

const PLACEHOLDER_TITLES = new Set([
  "",
  "Nouvelle section",
  "Section 1",
  "Nouveau chapitre",
  "Nouveau sous-chapitre",
]);

function emptyEntrepriseProgram(): TrainingProgramSection[] {
  return [
    {
      id: createId(),
      title: "Section 1",
      description: "",
      chapters: [
        {
          id: createId(),
          title: "Nouveau chapitre",
          subchapters: [{ id: createId(), title: "Nouveau sous-chapitre" }],
        },
      ],
    },
  ];
}

function programHasContent(sections: TrainingProgramSection[]) {
  return sections.some(
    (section) =>
      !PLACEHOLDER_TITLES.has(section.title.trim()) ||
      Boolean(section.description?.trim()) ||
      section.chapters.some(
        (chapter) =>
          !PLACEHOLDER_TITLES.has(chapter.title.trim()) ||
          chapter.subchapters.some((sub) => !PLACEHOLDER_TITLES.has(sub.title.trim())),
      ),
  );
}

export function EntrepriseSurmesureRequestForm({
  company,
  initialTitle,
  collaborators = [],
}: {
  company: SurMesureOrgContext | null;
  initialTitle?: string;
  collaborators?: SurmesureCollaborator[];
}) {
  const [draft, setDraft] = useState<SurMesureDraft>({
    ...EMPTY_SURMESURE_DRAFT,
    title: initialTitle?.trim() || "",
  });
  const [program, setProgram] = useState<TrainingProgramSection[]>(emptyEntrepriseProgram);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState<"autofill" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [preferredDate, setPreferredDate] = useState("");

  const autofill = async () => {
    if (prompt.trim().length < 8) {
      setError("Ajoutez au moins quelques mots pour décrire le besoin.");
      return;
    }
    setBusy("autofill");
    setError(null);
    try {
      const res = await fetch("/api/dashboard/entreprise/formations/surmesure-autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const json = (await res.json()) as {
        draft?: SurMesureDraft & { program?: TrainingProgramSection[] };
        error?: string;
      };
      if (!res.ok || !json.draft) throw new Error(json.error || "Byound AI n'a pas répondu.");
      setDraft({
        ...EMPTY_SURMESURE_DRAFT,
        ...json.draft,
        title: sentenceCaseTitle(json.draft.title || draft.title),
        brief: prompt.trim(),
        intra_price: "",
        inter_price: "",
        prerequisites: json.draft.prerequisites?.length ? json.draft.prerequisites : [""],
        objectives: json.draft.objectives?.length ? json.draft.objectives : [""],
        skills: json.draft.skills?.length ? json.draft.skills : [""],
        audience: json.draft.audience?.length ? json.draft.audience : [""],
        formats: json.draft.formats?.length ? json.draft.formats : ["Sur mesure"],
      });
      if (json.draft.program?.length) {
        setProgram(json.draft.program);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Byound AI n'a pas répondu.");
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    if (draft.title.trim().length < 3) {
      setError("Indiquez le nom de la formation.");
      return;
    }
    if (!draft.objectives.some((item) => item.trim())) {
      setError("Ajoutez au moins un objectif pédagogique.");
      return;
    }
    setBusy("submit");
    setError(null);
    try {
      const res = await fetch("/api/dashboard/entreprise/formations/surmesure-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          short_description: draft.short_description,
          duration: draft.duration,
          level: draft.level,
          domain: draft.domain,
          prerequisites: draft.prerequisites,
          specific_needs: draft.specific_needs,
          objectives: draft.objectives,
          audience: draft.audience,
          skills: draft.skills,
          formats: draft.formats,
          brief: prompt.trim() || draft.brief,
          program: programHasContent(program) ? program : [],
          participant_ids: participantIds,
          preferred_date: preferredDate,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Envoi impossible.");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setBusy(null);
    }
  };

  if (sent) {
    return (
      <div className="rounded-[28px] border border-violet-100 bg-white p-8">
        <p className="text-lg font-extrabold text-gray-950">Demande envoyée à Byound.</p>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Votre dossier n’est pas une formation publiée. Le suivi (demande, devis, convention) est dans l’onglet
          dédié.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/dashboard/entreprise/formations/suivi"
            className="inline-flex h-11 items-center rounded-full bg-[#0E1230] px-5 text-sm font-bold text-white"
          >
            Suivre la demande
          </Link>
          <Link
            href="/dashboard/entreprise/formations/demander"
            className="inline-flex h-11 items-center rounded-full border border-gray-200 px-5 text-sm font-bold text-gray-800"
          >
            Catalogue Byound
          </Link>
        </div>
      </div>
    );
  }

  const pickPlay = (play: SectorPlay) => {
    setDraft((current) => ({ ...current, title: play.title }));
    setPrompt(play.brief);
    setError(null);
    requestAnimationFrame(() => {
      document.getElementById("byound-ai-cadrage")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div className="space-y-6">
      <SurmesurePreconCards onPick={pickPlay} />
      {error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null}
      {company ? (
        <p className="text-sm text-gray-500">
          Dossier pour <span className="font-semibold text-gray-900">{company.name}</span>
          {company.city ? ` · ${company.city}` : ""}
        </p>
      ) : null}

      <section id="byound-ai-cadrage" className="rounded-[28px] border border-violet-200 bg-violet-50/70 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">Byound AI</p>
        <h2 className="mt-2 text-xl font-extrabold text-gray-950">Décrire le besoin</h2>
        <p className="mt-2 text-sm text-gray-600">
          Byound AI pré-remplit la fiche. Vous pouvez tout modifier avant d’envoyer la demande.
        </p>
        <textarea
          className={`${field} mt-4 min-h-[120px]`}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ex. Managers de proximité, besoin de mieux animer le feedback et les entretiens annuels, 2 jours en présentiel…"
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void autofill()}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy === "autofill" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy === "autofill" ? "Byound AI…" : "Byound AI"}
        </button>
      </section>

      <section className="space-y-4 rounded-[28px] border border-gray-100 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
        <div>
          <label className="block text-sm font-semibold text-gray-900">Nom de la formation</label>
          <input
            className={`${field} mt-2`}
            value={draft.title}
            onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
            placeholder="Ex. Leadership hybride pour managers"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-900">Description courte</label>
          <textarea
            className={`${field} mt-2`}
            rows={3}
            value={draft.short_description}
            onChange={(event) => setDraft((current) => ({ ...current, short_description: event.target.value }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-gray-900">Durée</label>
            <input
              className={`${field} mt-2`}
              value={draft.duration}
              onChange={(event) => setDraft((current) => ({ ...current, duration: event.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-900">Niveau</label>
            <input
              className={`${field} mt-2`}
              value={draft.level}
              onChange={(event) => setDraft((current) => ({ ...current, level: event.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-900">Domaine</label>
            <input
              className={`${field} mt-2`}
              value={draft.domain}
              onChange={(event) => setDraft((current) => ({ ...current, domain: event.target.value }))}
            />
          </div>
        </div>
        <ListField
          label="Objectifs pédagogiques"
          addLabel="Ajouter un objectif"
          items={draft.objectives}
          placeholder="Ex. Formuler un feedback constructif en situation réelle"
          onChange={(objectives) => setDraft((current) => ({ ...current, objectives }))}
        />
        <ListField
          label="Prérequis"
          addLabel="Ajouter un prérequis"
          items={draft.prerequisites}
          placeholder="Ex. Encadrer au moins une personne"
          onChange={(prerequisites) => setDraft((current) => ({ ...current, prerequisites }))}
        />
        <ListField
          label="Compétences visées"
          addLabel="Ajouter une compétence"
          items={draft.skills}
          placeholder="Ex. Conduire un entretien annuel"
          onChange={(skills) => setDraft((current) => ({ ...current, skills }))}
        />
        <ListField
          label="Public cible"
          addLabel="Ajouter un public"
          items={draft.audience}
          placeholder="Ex. Managers de proximité"
          onChange={(audience) => setDraft((current) => ({ ...current, audience }))}
        />
        <div>
          <label className="block text-sm font-semibold text-gray-900">Besoins spécifiques / adaptations</label>
          <textarea
            className={`${field} mt-2`}
            rows={2}
            value={draft.specific_needs}
            onChange={(event) => setDraft((current) => ({ ...current, specific_needs: event.target.value }))}
            placeholder="Accessibilité, rythme, contraintes métier…"
          />
        </div>
        <div className="space-y-3 rounded-2xl border border-dashed border-violet-200 bg-violet-50/40 p-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Contenu pédagogique</p>
            <p className="mt-1 text-sm text-gray-500">
              Nomenclature Byound : section → chapitres → sous-chapitres (activités). Byound AI vise un déroulé
              dense (plusieurs chapitres et activités par section). Vous pouvez tout modifier avant d’envoyer.
            </p>
          </div>
          <EntrepriseProgramEditor sections={program} onChange={setProgram} />
        </div>
      </section>

      <section className="space-y-3 rounded-[28px] border border-gray-100 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-lg font-extrabold text-gray-950">Collaborateurs concernés</h2>
          <p className="mt-1 text-sm leading-6 text-gray-500">
            Ils seront repris sur le devis Byound. {COLLABORATORS_SILENT_NOTICE}
            {participantIds.length ? (
              <span className="ml-1 font-semibold text-violet-700">
                {participantIds.length} sélectionné{participantIds.length > 1 ? "s" : ""}
              </span>
            ) : null}
          </p>
        </div>
        {collaborators.length === 0 ? (
          <p className="text-sm leading-6 text-gray-600">
            Aucun collaborateur dans l’annuaire pour l’instant.{" "}
            <Link href="/dashboard/entreprise/salaries" className="font-semibold text-violet-700">
              Ajoutez l’équipe
            </Link>{" "}
            ou envoyez la demande : Byound pourra les ajouter au devis ensuite.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="rounded-full border border-violet-200 bg-white px-3 py-1 text-xs font-semibold text-violet-700"
              onClick={() =>
                setParticipantIds((current) =>
                  current.length === collaborators.length ? [] : collaborators.map((person) => person.id),
                )
              }
            >
              {participantIds.length === collaborators.length ? "Tout désélectionner" : "Tout sélectionner"}
            </button>
            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {collaborators.map((person) => {
                const checked = participantIds.includes(person.id);
                const mail = String(person.email ?? "").trim();
                return (
                  <li key={person.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-2xl border bg-white px-3 py-2.5 transition",
                        checked
                          ? "border-violet-400 shadow-[0_0_0_1px_rgba(124,58,237,0.15)]"
                          : "border-gray-200 hover:border-violet-200",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setParticipantIds((current) =>
                            current.includes(person.id)
                              ? current.filter((id) => id !== person.id)
                              : [...current, person.id],
                          )
                        }
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-gray-900">{collaboratorName(person)}</span>
                        <span className="block truncate text-xs text-gray-500">
                          {[mail || "E-mail manquant", person.job_title].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section className="space-y-3 rounded-[28px] border border-gray-100 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
        <div>
          <label htmlFor="preferred-date" className="text-lg font-extrabold text-gray-950">
            Date souhaitée
          </label>
          <p className="mt-1 text-sm leading-6 text-gray-500">
            À titre indicatif : la session sera calée ensuite selon les formateurs disponibles côté Byound.
          </p>
        </div>
        <input
          id="preferred-date"
          type="date"
          className={field}
          value={preferredDate}
          min={new Date().toISOString().slice(0, 10)}
          onChange={(event) => setPreferredDate(event.target.value)}
        />
      </section>

      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void submit()}
        className="flex h-14 w-full items-center justify-center rounded-full bg-[#0E1230] text-[15px] font-extrabold text-white disabled:opacity-60"
      >
        {busy === "submit" ? "Envoi…" : "Envoyer la demande à Byound"}
      </button>
    </div>
  );
}
