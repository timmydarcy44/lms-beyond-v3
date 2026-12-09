"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SelectChip } from "@/components/expert/register/expert-register-ui";
import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { ProposalProgramEditor } from "@/components/expert/proposal-program-editor";
import { ProposalDayRateSlider } from "@/components/expert/proposal-day-rate-slider";
import {
  EXPERT_DAY_RATE_EUR,
  EXPERT_MAX_DAYS,
  EXPERT_RECOMMENDED_DAYS,
  dayRateFromTotal,
  emptyProposalProgram,
  programIsFilled,
} from "@/lib/expert/proposal-program";
import { stripLineList, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import {
  emptyProposalPedagogy,
  emptyProposalSkill,
  pedagogyError,
  pedagogyFromAiDraft,
  PROPOSAL_ATTESTATION_LABEL,
  PROPOSAL_BADGE_SETUP_EUR,
  PROPOSAL_OUTCOME_LEVELS,
  PROPOSAL_PEDAGOGY_METHODS,
  PROPOSAL_SKILL_EVALUATIONS,
  type ProposalPedagogy,
} from "@/lib/expert/proposal-pedagogy";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import {
  QUALIOPI_MODALITY_DETAIL_OPTIONS,
  QUALIOPI_PEDAGOGICAL_MODALITIES,
} from "@/lib/training-courses/qualiopi-fiche";

const field =
  "w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5 text-[15px] font-medium text-white outline-none placeholder:text-white/35 focus:border-[#7C83FF]";

const aiButton =
  "rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

const PUBLICS = ["Managers", "Commerciaux", "Équipes RH", "Direction", "Nouveaux arrivants", "Tous les collaborateurs"];
const FORMATS = ["En entreprise", "Au sein de Byound (Caen)", "E-learning", "Visio"];

const STATUS_LABEL: Record<FormationProposal["status"], string> = {
  pending: "En attente",
  approved: "Validée",
  rejected: "Refusée",
};

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function RevolutLines({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const rows = value.length ? value : [""];
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={`${placeholder}-${index}`} className="flex items-center gap-2">
          <input
            className={field}
            value={row}
            placeholder={`${placeholder} ${index + 1}`}
            onChange={(event) => {
              const next = [...rows];
              next[index] = event.target.value;
              onChange(next);
            }}
          />
          <button
            type="button"
            aria-label="Supprimer"
            onClick={() => {
              const next = rows.filter((_, rowIndex) => rowIndex !== index);
              onChange(next.length ? next : [""]);
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm text-white/70"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, ""])}
        className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#07080B]"
      >
        Ajouter une ligne
      </button>
    </div>
  );
}

function canEditProposal(status: FormationProposal["status"]) {
  return status === "pending" || status === "rejected";
}

export function ProposeFormationForm({ proposals }: { proposals: FormationProposal[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [consultOnly, setConsultOnly] = useState(false);
  const [title, setTitle] = useState("");
  const [presentation, setPresentation] = useState("");
  const [tagline, setTagline] = useState("");
  const [objectives, setObjectives] = useState<string[]>([""]);
  const [prerequisites, setPrerequisites] = useState<string[]>([""]);
  const [audiences, setAudiences] = useState<string[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [program, setProgram] = useState<TrainingProgramSection[]>(emptyProposalProgram);
  const [days, setDays] = useState(EXPERT_RECOMMENDED_DAYS);
  const [dayRate, setDayRate] = useState(EXPERT_DAY_RATE_EUR);
  const [pedagogy, setPedagogy] = useState<ProposalPedagogy>(emptyProposalPedagogy());
  const [coverUrl, setCoverUrl] = useState("");
  const [coverBusy, setCoverBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState<"presentation" | "content" | "objectifs" | "prerequis" | "tagline" | "pedagogy" | null>(null);
  const [sent, setSent] = useState(false);
  const locked = consultOnly;

  const resetForm = () => {
    setEditingId(null);
    setConsultOnly(false);
    setTitle("");
    setPresentation("");
    setTagline("");
    setObjectives([""]);
    setPrerequisites([""]);
    setAudiences([]);
    setFormats([]);
    setPedagogy(emptyProposalPedagogy());
    setProgram(emptyProposalProgram());
    setDays(EXPERT_RECOMMENDED_DAYS);
    setDayRate(EXPERT_DAY_RATE_EUR);
    setCoverUrl("");
    setSent(false);
  };

  const fillFromProposal = (proposal: FormationProposal, mode: "edit" | "consult") => {
    setEditingId(proposal.id);
    setConsultOnly(mode === "consult");
    setTitle(proposal.title);
    setPresentation(stripMarkdownCopy(proposal.presentation));
    setTagline(proposal.tagline ?? "");
    setObjectives(stripLineList(proposal.objectives).length ? stripLineList(proposal.objectives) : [""]);
    setPrerequisites(stripLineList(proposal.prerequisites).length ? stripLineList(proposal.prerequisites) : [""]);
    const known = new Set(PUBLICS);
    const selected: string[] = [];
    for (const row of proposal.audience.split(/[\n,]/).map((item) => item.trim()).filter(Boolean)) {
      if (known.has(row) && !selected.includes(row)) selected.push(row);
    }
    setAudiences(selected);
    setFormats(proposal.formats);
    setPedagogy(proposal.pedagogy ?? emptyProposalPedagogy());
    setProgram(proposal.program.length ? proposal.program : emptyProposalProgram());
    const nextDays = proposal.durationDays || EXPERT_RECOMMENDED_DAYS;
    setDays(nextDays);
    setDayRate(dayRateFromTotal(proposal.priceEur, nextDays));
    setCoverUrl(proposal.coverUrl ?? "");
    setSent(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const draftLines = async (kind: "objectifs" | "prerequis") => {
    if (title.trim().length < 3) {
      toast.error("Indiquez d'abord le nom de la formation.");
      return;
    }
    if (presentation.trim().length < 40) {
      toast.error("Décrivez d'abord la formation.");
      return;
    }
    setAi(kind);
    try {
      const res = await fetch("/api/course-builder/lines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, title, context: presentation }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(json?.lines) || !json.lines.length) {
        throw new Error(json?.error || "Byound AI n'a pas répondu.");
      }
      const next = stripLineList(json.lines.join("\n"));
      if (kind === "objectifs") setObjectives(next);
      else setPrerequisites(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Byound AI n'a pas répondu.");
    } finally {
      setAi(null);
    }
  };

  const draft = async (kind: "presentation" | "content" | "tagline" | "pedagogy") => {
    if (title.trim().length < 3) {
      toast.error("Indiquez d'abord le nom de la formation.");
      return;
    }
    if ((kind === "content" || kind === "tagline" || kind === "pedagogy") && presentation.trim().length < 40) {
      toast.error("Décrivez d'abord la formation.");
      return;
    }
    if (
      kind === "content" &&
      programIsFilled(program) &&
      !window.confirm("Byound AI remplace le programme actuel. Continuer ?")
    ) {
      return;
    }
    if (
      kind === "pedagogy" &&
      pedagogy.skills.some((row) => row.skill.trim()) &&
      !window.confirm("Byound AI remplace le niveau, les compétences et les modalités. Continuer ?")
    ) {
      return;
    }
    setAi(kind);
    try {
      const res = await fetch("/api/expert/formations/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          presentation,
          objectives: objectives.filter((line) => line.trim()).join("\n"),
          audiences,
          formats,
          days,
          dayRate,
          recognition: pedagogy.recognition,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Byound AI n'a pas répondu.");
      if (kind === "presentation" || kind === "tagline") {
        if (!json?.text) throw new Error(json?.error || "Byound AI n'a pas répondu.");
        const clean = stripMarkdownCopy(json.text);
        if (kind === "tagline") setTagline(clean.slice(0, 160));
        else setPresentation(clean);
        return;
      }
      if (kind === "pedagogy") {
        const nextPedagogy = pedagogyFromAiDraft(json.pedagogy, pedagogy.recognition);
        if (!nextPedagogy) throw new Error(json?.error || "Byound AI n’a pas structuré le bloc pédagogique.");
        setPedagogy(nextPedagogy);
        toast.success("Bloc pédagogique proposé. Vous pouvez encore ajuster.");
        return;
      }
      if (!Array.isArray(json?.program) || !programIsFilled(json.program)) {
        throw new Error(json?.error || "Byound AI n’a pas structuré le programme.");
      }
      setProgram(json.program);
      toast.success("Programme structuré. Vous pouvez encore modifier, enlever ou ajouter des contenus.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Byound AI n'a pas répondu.");
    } finally {
      setAi(null);
    }
  };

  const submit = async () => {
    if (locked) return;
    const objectiveText = objectives.map((line) => line.trim()).filter(Boolean).join("\n");
    const prerequisiteText = prerequisites.map((line) => line.trim()).filter(Boolean).join("\n");
    const missing =
      title.trim().length < 3
        ? "Indiquez le nom de la formation."
        : presentation.trim().length < 8
          ? "Décrivez la formation."
          : !objectiveText
            ? "Ajoutez au moins un objectif pédagogique."
            : !prerequisiteText
              ? "Ajoutez au moins un prérequis."
              : !audiences.length
                ? "Choisissez au moins un public."
                : !formats.length
                  ? "Choisissez au moins un format."
                  : !programIsFilled(program)
                    ? "Ajoutez au moins une section, un chapitre et un sous-chapitre."
                    : !coverUrl
                      ? "Ajoutez une image de couverture."
                    : pedagogyError(pedagogy);
    if (missing) {
      toast.error(missing);
      return;
    }
    setBusy(true);
    try {
      const url = editingId ? `/api/expert/formations/proposals/${editingId}` : "/api/expert/formations/proposals";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          presentation,
          objectives: objectiveText,
          prerequisites: prerequisiteText,
          audiences,
          formats,
          program,
          days,
          coverUrl,
          tagline,
          dayRate,
          pedagogy,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Envoi impossible.");
      const wasEdit = Boolean(editingId);
      resetForm();
      setSent(true);
      toast.success(
        wasEdit
          ? json?.mailed
            ? "Corrections envoyées. Byound a été prévenu."
            : "Proposition mise à jour."
          : json?.mailed
            ? "Proposition envoyée. Byound a été prévenu."
            : "Proposition envoyée.",
      );
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible.");
    } finally {
      setBusy(false);
    }
  };

  const removeProposal = async (proposal: FormationProposal) => {
    if (!confirm(`Supprimer « ${proposal.title} » ?`)) return;
    try {
      const res = await fetch(`/api/expert/formations/proposals/${proposal.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Suppression impossible.");
      toast.success("Proposition supprimée.");
      if (editingId === proposal.id) resetForm();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Suppression impossible.");
    }
  };

  return (
    <div className="space-y-4">
      {sent ? (
        <p className="rounded-[24px] border border-white/10 bg-white/[0.06] px-5 py-4 text-sm font-semibold text-white" role="status">
          Proposition enregistrée. Byound a reçu l’alerte.
        </p>
      ) : null}
      {locked ? (
        <p className="rounded-[24px] border border-white/10 bg-white/[0.06] px-5 py-4 text-sm font-semibold text-white" role="status">
          Formation validée par Super : consultation uniquement.
        </p>
      ) : null}
      {editingId && !locked ? (
        <p className="rounded-[24px] border border-amber-500/20 bg-amber-500/10 px-5 py-4 text-sm font-semibold text-amber-50" role="status">
          Correction de la proposition. Super recevra de nouveau le dossier s’il avait été refusé.
        </p>
      ) : null}
      <form
        className="space-y-6 rounded-[28px] border border-white/[0.08] bg-white/[0.04] p-5 backdrop-blur-xl sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={locked} className="space-y-6 border-0 p-0">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-white">Nom de la formation</span>
          <input className={field} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required />
        </label>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Décrire la formation</p>
            <button type="button" className={aiButton} disabled={ai === "presentation"} onClick={() => void draft("presentation")}>
              {ai === "presentation" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <textarea className={`${field} min-h-32`} value={presentation} onChange={(event) => setPresentation(event.target.value)} maxLength={4000} placeholder="À la main, ou avec Byound AI" />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Accroche (une phrase)</p>
            <button type="button" className={aiButton} disabled={ai === "tagline"} onClick={() => void draft("tagline")}>
              {ai === "tagline" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <input
            className={field}
            value={tagline}
            onChange={(event) => setTagline(event.target.value)}
            maxLength={160}
            placeholder="Ce que les équipes sauront faire après la session"
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Objectifs pédagogiques</p>
            <button type="button" className={aiButton} disabled={ai === "objectifs"} onClick={() => void draftLines("objectifs")}>
              {ai === "objectifs" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <p className="text-xs text-white/40">Byound AI lit la description ci-dessus.</p>
          <RevolutLines value={objectives} onChange={setObjectives} placeholder="Objectif" />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Prérequis</p>
            <button type="button" className={aiButton} disabled={ai === "prerequis"} onClick={() => void draftLines("prerequis")}>
              {ai === "prerequis" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <RevolutLines value={prerequisites} onChange={setPrerequisites} placeholder="Prérequis" />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Publics</p>
          <div className="flex flex-wrap gap-2">
            {PUBLICS.map((item) => (
              <SelectChip key={item} label={item} selected={audiences.includes(item)} onToggle={() => setAudiences((current) => toggle(current, item))} />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Formats</p>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((item) => (
              <SelectChip key={item} label={item} selected={formats.includes(item)} onToggle={() => setFormats((current) => toggle(current, item))} />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-white">Nombre de journées</p>
          <p className="text-xs text-white/45">Byound préconise 2 jours.</p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: EXPERT_MAX_DAYS }, (_, index) => index + 1).map((value) => (
              <SelectChip
                key={value}
                label={value === EXPERT_RECOMMENDED_DAYS ? `${value} j. (conseillé)` : `${value} j.`}
                selected={days === value}
                onToggle={() => setDays(value)}
              />
            ))}
          </div>
        </div>

        <ProposalDayRateSlider days={days} dayRate={dayRate} onChange={setDayRate} disabled={locked} />

        <div className="space-y-2">
          <p className="text-sm font-semibold text-white">Image de couverture</p>
          <p className="text-xs text-white/45">JPEG, PNG ou WebP, affichée sur la fiche publique.</p>
          {coverUrl ? (
            <span className="block h-40 w-full rounded-2xl bg-cover bg-center" style={{ backgroundImage: `url(${coverUrl})` }} />
          ) : null}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="block w-full text-sm text-white/70 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-bold file:text-[#07080B]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setCoverBusy(true);
              const body = new FormData();
              body.append("file", file);
              body.append("folder", "expert-covers");
              void fetch("/api/upload", { method: "POST", body })
                .then(async (res) => {
                  const json = await res.json().catch(() => ({}));
                  if (!res.ok) throw new Error(json?.error || "Envoi de la cover impossible.");
                  setCoverUrl(String(json.url ?? ""));
                })
                .catch((error) => toast.error(error instanceof Error ? error.message : "Envoi de la cover impossible."))
                .finally(() => setCoverBusy(false));
            }}
          />
          {coverBusy ? <p className="text-xs text-white/45">Envoi de l’image…</p> : null}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Niveau, compétences et modalités</p>
            <button type="button" className={aiButton} disabled={ai === "pedagogy"} onClick={() => void draft("pedagogy")}>
              {ai === "pedagogy" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <p className="text-xs text-white/45">
            Byound AI propose le niveau visé, les compétences, la modalité Qualiopi et les méthodes à partir de la description. L’Open Badge reste un choix à part.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Niveau attendu en fin de formation</p>
          <p className="text-xs text-white/45">Ce que les participants doivent maîtriser à l’issue des journées.</p>
          <div className="flex flex-wrap gap-2">
            {PROPOSAL_OUTCOME_LEVELS.map((item) => (
              <SelectChip
                key={item.id}
                label={item.label}
                selected={pedagogy.outcomeLevel === item.id}
                onToggle={() => setPedagogy((current) => ({ ...current, outcomeLevel: item.id }))}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Compétences développées</p>
          <p className="text-xs text-white/45">Tableau public : compétence, niveau attendu, évaluation, reconnaissance.</p>
          <div className="space-y-3">
            {pedagogy.skills.map((row, index) => (
              <div key={`skill-${index}`} className="space-y-2 rounded-2xl border border-white/10 p-4">
                <input
                  className={field}
                  value={row.skill}
                  placeholder={`Compétence ${index + 1}`}
                  onChange={(event) =>
                    setPedagogy((current) => ({
                      ...current,
                      skills: current.skills.map((item, j) => (j === index ? { ...item, skill: event.target.value } : item)),
                    }))
                  }
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="text-xs text-white/45">
                    Niveau attendu
                    <select
                      className={`${field} mt-1`}
                      value={row.level}
                      onChange={(event) =>
                        setPedagogy((current) => ({
                          ...current,
                          skills: current.skills.map((item, j) =>
                            j === index ? { ...item, level: Number(event.target.value) } : item,
                          ),
                        }))
                      }
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <option key={value} value={value}>
                          {value} / 5
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-white/45">
                    Évaluation
                    <select
                      className={`${field} mt-1`}
                      value={row.evaluation}
                      onChange={(event) =>
                        setPedagogy((current) => ({
                          ...current,
                          skills: current.skills.map((item, j) =>
                            j === index ? { ...item, evaluation: event.target.value } : item,
                          ),
                        }))
                      }
                    >
                      {PROPOSAL_SKILL_EVALUATIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-xs text-white/40">Reconnaissance : {PROPOSAL_ATTESTATION_LABEL}</p>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setPedagogy((current) => ({ ...current, skills: [...current.skills, emptyProposalSkill()] }))}
              className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#07080B]"
            >
              Ajouter une compétence
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Modalités pédagogiques</p>
          <p className="text-xs text-white/45">Mêmes choix que pour une formation du catalogue Byound.</p>
          <label className="block space-y-2">
            <span className="text-xs text-white/45">Modalité</span>
            <select
              className={field}
              value={pedagogy.pedagogicalModality}
              onChange={(event) => setPedagogy((current) => ({ ...current, pedagogicalModality: event.target.value }))}
            >
              <option value="">— Choisir —</option>
              {QUALIOPI_PEDAGOGICAL_MODALITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs text-white/45">Description des modalités</span>
            <select
              className={field}
              value={QUALIOPI_MODALITY_DETAIL_OPTIONS.find((item) => item.text === pedagogy.pedagogicalModalityDetail)?.id ?? ""}
              onChange={(event) => {
                const opt = QUALIOPI_MODALITY_DETAIL_OPTIONS.find((item) => item.id === event.target.value);
                setPedagogy((current) => ({ ...current, pedagogicalModalityDetail: opt?.text ?? "" }));
              }}
            >
              <option value="">— Choisir —</option>
              {QUALIOPI_MODALITY_DETAIL_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            {pedagogy.pedagogicalModalityDetail ? (
              <p className="text-xs leading-relaxed text-white/50">{pedagogy.pedagogicalModalityDetail}</p>
            ) : null}
          </label>
          <p className="text-xs text-white/45">Méthodes pédagogiques</p>
          <div className="flex flex-wrap gap-2">
            {PROPOSAL_PEDAGOGY_METHODS.map((item) => (
              <SelectChip
                key={item}
                label={item}
                selected={pedagogy.methods.includes(item)}
                onToggle={() => setPedagogy((current) => ({ ...current, methods: toggle(current.methods, item) }))}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Type de reconnaissance</p>
          <label className="flex items-start gap-3 rounded-2xl border border-white/10 p-4 text-sm text-white">
            <input
              type="radio"
              name="recognition"
              checked={pedagogy.recognition === "attestation"}
              onChange={() => setPedagogy((current) => ({ ...current, recognition: "attestation" }))}
              className="mt-1"
            />
            <span>
              <span className="font-semibold">{PROPOSAL_ATTESTATION_LABEL}</span>
              <span className="mt-1 block text-xs text-white/45">Remise à chaque participant. Pas d’Open Badge.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-2xl border border-white/10 p-4 text-sm text-white">
            <input
              type="radio"
              name="recognition"
              checked={pedagogy.recognition === "badge_request"}
              onChange={() => setPedagogy((current) => ({ ...current, recognition: "badge_request" }))}
              className="mt-1"
            />
            <span>
              <span className="font-semibold">Créer un Open Badge Byound — {PROPOSAL_BADGE_SETUP_EUR} € HT</span>
              <span className="mt-1 block text-xs text-white/45">
                Byound met en place un badge dédié. Tant qu’il n’est pas créé, la fiche affiche uniquement l’attestation.
              </span>
            </span>
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white">Contenu</p>
            <button type="button" className={aiButton} disabled={ai === "content"} onClick={() => void draft("content")}>
              {ai === "content" ? "Byound AI…" : "Byound AI"}
            </button>
          </div>
          <p className="text-xs text-white/45">
            Byound AI structure sections, chapitres et sous-chapitres à partir de la description. Vous pouvez ensuite modifier ou supprimer. La durée et le tarif viennent du nombre de jours choisi plus haut.
          </p>
          <ProposalProgramEditor sections={program} onChange={setProgram} days={days} dayRate={dayRate} />
        </div>

        </fieldset>
        {locked ? (
          <button
            type="button"
            onClick={resetForm}
            className="flex h-14 w-full items-center justify-center rounded-full border border-white/15 text-[15px] font-extrabold text-white"
          >
            Fermer
          </button>
        ) : (
          <div className="space-y-3">
            <button
              type="submit"
              disabled={busy}
              className="flex h-14 w-full items-center justify-center rounded-full bg-white text-[15px] font-extrabold text-[#07080B] disabled:opacity-60"
            >
              {busy ? "Envoi…" : editingId ? "Enregistrer les corrections" : "Proposer la formation"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="flex h-12 w-full items-center justify-center rounded-full border border-white/15 text-sm font-bold text-white/80"
              >
                Annuler
              </button>
            ) : null}
          </div>
        )}
      </form>

      {proposals.length ? (
        <ul className="space-y-3">
          {proposals.map((item) => (
            <li key={item.id} className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-base font-extrabold text-white">{item.title}</p>
                <span className="shrink-0 text-xs font-bold text-white/45">{STATUS_LABEL[item.status]}</span>
              </div>
              {item.durationLabel || item.priceEur != null ? (
                <p className="mt-1 text-sm text-white/55">
                  {[item.durationLabel, item.priceEur != null ? `${item.priceEur.toLocaleString("fr-FR")} € HT` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              {item.reviewNote ? <p className="mt-2 text-sm text-white/55">{item.reviewNote}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {canEditProposal(item.status) ? (
                  <>
                    <button
                      type="button"
                      onClick={() => fillFromProposal(item, "edit")}
                      className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeProposal(item)}
                      className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-100"
                    >
                      Supprimer
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => fillFromProposal(item, "consult")}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Consulter
                  </button>
                )}
                {item.status === "approved" && item.publicSlug ? (
                  <a
                    href={`/experts/${item.expertId}/formations/${item.publicSlug}`}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Voir la page publique
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-white/45">Aucune proposition envoyée.</p>
      )}
    </div>
  );
}
