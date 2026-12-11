"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import { formatEuro } from "@/lib/money/format-euro";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { programChangedSinceSend } from "@/lib/training-courses/program-hash";
import {
  addChapter,
  addSection,
  addSubchapter,
  countProgram,
  duplicateChapter,
  duplicateSection,
  patchChapter,
  patchSection,
  patchSubchapter,
  removeChapter,
  removeSection,
  removeSubchapter,
  reorderChapters,
  reorderSections,
  reorderSubchapters,
} from "@/lib/training-courses/program-mutations";
import { formatPriceHt } from "@/lib/training-courses/proposal-view";
import {
  pipelineTodo,
  primaryActionForCourse,
  resolvePipelineStep,
  statusChip,
  type PipelineKind,
} from "@/lib/training-courses/proposal-pipeline";
import { qualiopiCriteria, type QualiopiCriterion } from "@/lib/training-courses/qualiopi-completeness";
import { sectionColor } from "@/lib/training-courses/section-colors";
import { sectionDayTag } from "@/lib/training-courses/section-days";
import { buildSessionPlan, parseFormationDuration } from "@/lib/training-courses/surmesure-planning";
import {
  type SurMesureCourse,
  splitPrerequisites,
  surmesureDetailHref,
  surmesureEditHref,
} from "@/lib/training-courses/surmesure-ui";
import { AccountFormationRequestWizard } from "@/components/control/account-formation-request-wizard";
import { AccountSurMesureDeck } from "@/components/control/account-surmesure-deck";
import { IssueInvoicePanel } from "@/components/control/issue-invoice-panel";
import { MiniPlanning } from "@/components/control/surmesure-detail/mini-planning";
import { ProgramOutline } from "@/components/control/surmesure-detail/program-outline";
import { ProposalHeader } from "@/components/control/surmesure-detail/proposal-header";
import { QualiopiChecklist } from "@/components/control/surmesure-detail/qualiopi-checklist";
import { SectionEditor } from "@/components/control/surmesure-detail/section-editor";
import { StatusStepper } from "@/components/control/surmesure-detail/status-stepper";
import { CARD, FOCUS, INNER, LINK } from "@/components/control/surmesure-detail/chrome";
import {
  COLLABORATORS_SILENT_NOTICE,
  formatPreferredDateFr,
  type RequestCollaborator,
} from "@/lib/formation-dossier/preferred-date";
import { OrgSurMesureProposalFiche } from "@/components/org/org-surmesure-proposal-fiche";

type WizardPerson = {
  userId: string;
  name: string;
  email: string;
  invited?: boolean;
};

type OrgAddress = {
  addressLine: string | null;
  addressZip: string | null;
  addressCity: string | null;
  siret?: string | null;
};

type ActivityRow = {
  action?: string;
  created_at?: string;
  payload?: Record<string, unknown> | null;
};

type TabId = "overview" | "programme" | "planning" | "tarif" | "historique";

const TABS: TabId[] = ["overview", "programme", "planning", "tarif", "historique"];

function isTab(value: string | null): value is TabId {
  return TABS.includes(value as TabId);
}

export function AccountSurMesurePresentation({
  organizationId,
  organizationName,
  initialCourse,
  people = [],
  contactEmail = null,
  contactName = null,
  orgAddress = null,
  activity = [],
  initialQuotes = [],
  pipelineKind = "cocreate",
  linkedDossierId = null,
  initialParticipantEmails = [],
  preferredDate = null,
  requestCollaborators = [],
}: {
  organizationId: string;
  organizationName: string;
  initialCourse: SurMesureCourse;
  people?: WizardPerson[];
  contactEmail?: string | null;
  contactName?: string | null;
  orgAddress?: OrgAddress | null;
  activity?: ActivityRow[];
  initialQuotes?: QuoteToInvoice[];
  pipelineKind?: PipelineKind;
  linkedDossierId?: string | null;
  initialParticipantEmails?: string[];
  preferredDate?: string | null;
  requestCollaborators?: RequestCollaborator[];
}) {
  const router = useRouter();
  const search = useSearchParams();
  const tab = isTab(search.get("tab")) ? search.get("tab")! : "overview";
  const [course, setCourse] = useState(initialCourse);
  const [structure, setStructure] = useState<TrainingProgramSection[]>(
    initialCourse.program_structure ?? [],
  );
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("saved");
  const [generating, setGenerating] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [foreignClients, setForeignClients] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<QuoteToInvoice[]>(initialQuotes);
  const [docSending, setDocSending] = useState(false);
  const [editField, setEditField] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialCourse.program_structure?.[0]?.id ?? null,
  );
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const api = `/api/super/comptes-clients/${organizationId}/surmesure/${course.id}`;

  useEffect(() => {
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, []);

  useEffect(() => {
    void (async () => {
      const res = await fetch(
        `/api/super/comptes-clients/${organizationId}/invoices?training_course_id=${encodeURIComponent(course.id)}`,
      );
      const json = (await res.json().catch(() => ({}))) as { quotes?: QuoteToInvoice[] };
      if (res.ok) setQuotes(json.quotes ?? []);
    })();
  }, [organizationId, course.id]);

  const counts = countProgram(structure);
  const sessionPlan = useMemo(
    () => buildSessionPlan(structure, course.duration),
    [structure, course.duration],
  );
  const duration = parseFormationDuration(course.duration);
  const pipeline = resolvePipelineStep(course, quotes, pipelineKind);
  const chip = statusChip(course, organizationName, pipelineKind, pipeline);
  const primary = primaryActionForCourse(course, pipeline, pipelineKind, quotes);
  const stale =
    Boolean(course.proposed_at || course.proposal_status === "accepted") &&
    programChangedSinceSend(structure, course.proposal_program_hash);
  const criteria = qualiopiCriteria(course, structure);
  const selected = structure.find((s) => s.id === selectedSectionId) ?? structure[0] ?? null;
  const selectedIndex = selected ? structure.findIndex((s) => s.id === selected.id) : 0;
  const prerequisites = splitPrerequisites(course.prerequisites).filter(Boolean);

  function setTab(next: TabId) {
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  }

  async function persistStructure(next: TrainingProgramSection[]) {
    setSaveState("saving");
    try {
      const res = await fetch(api, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ program_structure: next }),
      });
      const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
      if (!res.ok || !json.course) throw new Error(json.error || "Maj structure impossible");
      setCourse({ ...json.course, program_structure: next });
      setSaveState("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Maj structure impossible");
      setSaveState("idle");
    }
  }

  function onStructureChange(next: TrainingProgramSection[]) {
    setStructure(next);
    setSaveState("saving");
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      void persistStructure(next);
    }, 450);
  }

  async function patchCourse(body: Record<string, unknown>) {
    const res = await fetch(api, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      course?: SurMesureCourse;
      error?: string;
      code?: string;
      foreignClients?: string[];
    };
    if (res.status === 409 && json.code === "foreign_client_mention") {
      setForeignClients(json.foreignClients ?? []);
      throw new Error(json.error || "Mention d’un autre client");
    }
    if (!res.ok || !json.course) throw new Error(json.error || "Enregistrement impossible");
    setCourse(json.course);
    if (json.course.program_structure) setStructure(json.course.program_structure);
  }

  async function regenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`${api}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as {
        course?: SurMesureCourse;
        program_structure?: TrainingProgramSection[];
        error?: string;
        warning?: string;
      };
      if (!res.ok) throw new Error(json.error || "Génération impossible");
      const next = json.program_structure ?? json.course?.program_structure ?? [];
      setStructure(next);
      if (json.course) setCourse(json.course);
      setSelectedSectionId(next[0]?.id ?? null);
      setNotice(json.warning?.trim() || "Structure régénérée.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Génération impossible");
    } finally {
      setGenerating(false);
    }
  }

  async function proposeToClient(confirmForeignClients = false) {
    setProposing(true);
    setError(null);
    try {
      if (persistTimer.current) {
        clearTimeout(persistTimer.current);
        persistTimer.current = null;
        await persistStructure(structure);
      }
      const res = await fetch(`${api}/propose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmForeignClients }),
      });
      const json = (await res.json()) as {
        course?: SurMesureCourse;
        error?: string;
        code?: string;
        foreignClients?: string[];
      };
      if (res.status === 409 && json.code === "foreign_client_mention") {
        setForeignClients(json.foreignClients ?? []);
        setError(json.error || "Cette proposition mentionne un autre client.");
        return;
      }
      if (!res.ok || !json.course) throw new Error(json.error || "Proposition impossible");
      setForeignClients([]);
      setCourse(json.course);
      setNotice("Proposition envoyée à la RH.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proposition impossible");
    } finally {
      setProposing(false);
    }
  }

  async function duplicateCourse() {
    const res = await fetch(`${api}/duplicate`, { method: "POST" });
    const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
    if (!res.ok || !json.course) {
      setError(json.error || "Duplication impossible");
      return;
    }
    router.push(surmesureDetailHref(organizationId, json.course.id));
  }

  async function reloadQuotes() {
    const res = await fetch(
      `/api/super/comptes-clients/${organizationId}/invoices?training_course_id=${encodeURIComponent(course.id)}`,
    );
    const json = (await res.json().catch(() => ({}))) as { quotes?: QuoteToInvoice[] };
    if (res.ok) setQuotes(json.quotes ?? []);
  }

  function dossierIdForCourse() {
    return (
      quotes.find((q) => q.trainingCourseId === course.id)?.dossierId ?? linkedDossierId
    );
  }

  async function sendLinkedDocument(kind: "devis" | "convention") {
    const dossierId = dossierIdForCourse();
    if (!dossierId) {
      setError("Aucun dossier lié à cette demande. Créez d’abord le devis.");
      return;
    }
    const label = kind === "devis" ? "le devis" : "la convention";
    if (!window.confirm(`Envoyer ${label} au contact du dossier ?`)) return;
    setDocSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/super-admin/crm/formation-dossiers/${dossierId}/documents/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const json = (await res.json()) as { error?: string; sent_to?: string[] };
      if (!res.ok) throw new Error(json.error || "Envoi impossible");
      setNotice(
        json.sent_to?.length
          ? `${kind === "devis" ? "Devis" : "Convention"} envoyé${kind === "devis" ? "" : "e"} à ${json.sent_to.join(", ")}.`
          : `${kind === "devis" ? "Devis" : "Convention"} envoyé${kind === "devis" ? "" : "e"}.`,
      );
      await reloadQuotes();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setDocSending(false);
    }
  }

  function onPrimary() {
    if (primary.kind === "create_quote") {
      setQuoteOpen(true);
      return;
    }
    if (primary.kind === "send_quote") {
      void sendLinkedDocument("devis");
      return;
    }
    if (primary.kind === "view_request") {
      setRequestOpen(true);
      return;
    }
    if (primary.kind === "send_convention") {
      void sendLinkedDocument("convention");
      return;
    }
    if (primary.kind === "open_dossier") {
      router.push(`/super/organisations/${organizationId}?tab=dossiers`);
      return;
    }
    void proposeToClient();
  }

  function completeCriterion(item: QualiopiCriterion) {
    if (item.completeTab === "programme") {
      setTab("programme");
      return;
    }
    setTab("overview");
    setEditField(item.completeField);
  }

  const history = buildHistory(course, organizationName, quotes, activity);

  return (
    <div className="space-y-5 text-[13.5px]">
      <ProposalHeader
        organizationName={organizationName}
        course={course}
        sectionsCount={counts.sections}
        chaptersCount={counts.chapters}
        chip={chip}
        primaryLabel={proposing || docSending ? "Envoi…" : primary.label}
        onPrimary={onPrimary}
        onPreview={() => setPreviewOpen(true)}
        onPdf={() => {
          window.open(`${api}/pdf`, "_blank", "noopener,noreferrer");
        }}
        onUpdateProposal={() => void proposeToClient()}
        onEditFiche={() => router.push(surmesureEditHref(organizationId, course.id))}
        onRegenerate={() => void regenerate()}
        onPresentation={() => setDeckOpen(true)}
        onDuplicate={() => void duplicateCourse()}
        regenerating={generating}
        kindLabel={pipelineKind === "incoming" ? "Demande entrante" : "Sur-mesure"}
        hideProposalActions={pipelineKind === "incoming"}
        preferredDateLabel={preferredDate ? formatPreferredDateFr(preferredDate) : null}
      />

      <StatusStepper
        current={pipeline}
        kind={pipelineKind}
        todo={pipelineTodo(
          pipeline,
          course.proposal_status === "change_requested",
          pipelineKind,
          quotes,
          course,
        )}
      />

      {error ? <p className="text-sm text-[#FF8A80]">{error}</p> : null}
      {foreignClients.length ? (
        <div className={`${CARD} border-[#F2CF6B]/40`}>
          <p className="font-semibold text-[#F2CF6B]">
            Cette proposition mentionne {foreignClients.join(", ")}. Vérifiez avant l’envoi.
          </p>
          <button
            type="button"
            className={`${FOCUS} mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]`}
            onClick={() => void proposeToClient(true)}
          >
            Confirmer l’envoi malgré tout
          </button>
        </div>
      ) : null}
      {notice ? <p className="text-sm text-[#6BE39B]">{notice}</p> : null}
      {pipelineKind === "incoming" || preferredDate || requestCollaborators.length ? (
        <section className={`${CARD} space-y-4`}>
          <div>
            <h2 className="text-[16px] font-extrabold text-[#EEF0F8]">Demande RH</h2>
            <p className="mt-1 text-[13px] leading-5 text-[#8F98B8]">{COLLABORATORS_SILENT_NOTICE}</p>
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8F98B8]">
              Date souhaitée
            </p>
            {preferredDate ? (
              <>
                <p className="mt-1 font-semibold text-[#EEF0F8]">{formatPreferredDateFr(preferredDate)}</p>
                <p className="mt-0.5 text-[13px] text-[#8F98B8]">
                  Indicative — à confirmer selon les formateurs Byound.
                </p>
              </>
            ) : (
              <p className="mt-1 text-[#8F98B8]">Non indiquée.</p>
            )}
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8F98B8]">
              Collaborateurs concernés
              {requestCollaborators.length ? ` · ${requestCollaborators.length}` : ""}
            </p>
            {requestCollaborators.length === 0 ? (
              <p className="mt-1 text-[#8F98B8]">Aucun collaborateur listé sur la demande.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {requestCollaborators.map((person) => (
                  <li
                    key={`${person.email ?? person.name}`}
                    className={`${INNER} px-3 py-2`}
                  >
                    <p className="font-semibold text-[#EEF0F8]">{person.name}</p>
                    <p className="text-[12.5px] text-[#8F98B8]">
                      {[person.email, person.jobTitle].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      <nav className="flex flex-wrap gap-1 border-b border-[#1E2747]" aria-label="Onglets formation">
        {(
          [
            ["overview", "Vue d'ensemble", null],
            ["programme", "Programme", counts.chapters],
            ["planning", "Planning", duration.halfDays],
            ["tarif", "Tarif et devis", null],
            ["historique", "Historique", history.length],
          ] as Array<[TabId, string, number | null]>
        ).map(([id, label, count]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`${FOCUS} relative px-3 py-2.5 text-[13.5px] ${
                active ? "font-extrabold text-[#EEF0F8]" : "text-[#8F98B8]"
              }`}
            >
              {label}
              {count != null ? <span className="ml-1 text-[12px] text-[#8F98B8]">{count}</span> : null}
              {active ? (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#6E5BFF]" />
              ) : null}
            </button>
          );
        })}
      </nav>

      {tab === "overview" ? (
        <div className="grid gap-4 min-[1200px]:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            <EditableListCard
              title="Objectifs pédagogiques"
              items={course.objectives ?? []}
              editing={editField === "objectives"}
              onEdit={() => setEditField("objectives")}
              onSave={async (items) => {
                await patchCourse({ objectives: items });
                setEditField(null);
              }}
              numbered
            />
            <ChipCard
              title="Compétences visées"
              items={course.skills ?? []}
              editing={editField === "skills"}
              onEdit={() => setEditField("skills")}
              onSave={async (items) => {
                await patchCourse({ skills: items });
                setEditField(null);
              }}
              emptyLabel="Aucune compétence"
            />
            <div className={`${CARD} grid gap-6 min-[800px]:grid-cols-2`}>
              <ChipCard
                nested
                title="Public"
                items={course.audience ?? []}
                tone="blue"
                editing={editField === "audience"}
                onEdit={() => setEditField("audience")}
                onSave={async (items) => {
                  await patchCourse({ audience: items });
                  setEditField(null);
                }}
                emptyLabel="Aucun public"
              />
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[16px] font-extrabold">Prérequis</h2>
                  <button type="button" className={LINK} onClick={() => setEditField("prerequisites")}>
                    {prerequisites.length ? "Modifier" : "Ajouter"}
                  </button>
                </div>
                {editField === "prerequisites" ? (
                  <ListEditor
                    items={prerequisites}
                    onSave={async (items) => {
                      await patchCourse({ prerequisites: items.join("\n") });
                      setEditField(null);
                    }}
                  />
                ) : prerequisites.length ? (
                  <ul className="space-y-2">
                    {prerequisites.map((item) => (
                      <li key={item} className="flex gap-2 text-[#EEF0F8]">
                        <span className="text-[#6BE39B]">✓</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#8F98B8]">Aucun prérequis</p>
                )}
              </div>
            </div>
            {editField === "evaluation" || editField === "trainer" || editField === "handicap" ? (
              <section className={CARD} id={editField}>
                <h2 className="text-[16px] font-extrabold">
                  {editField === "evaluation"
                    ? "Modalités d'évaluation"
                    : editField === "trainer"
                      ? "Formateur"
                      : "Accessibilité handicap"}
                </h2>
                {editField === "evaluation" ? (
                  <div className="mt-3 space-y-2">
                    {(["proposal_eval_before", "proposal_eval_during", "proposal_eval_after"] as const).map(
                      (key, i) => (
                        <input
                          key={key}
                          className={`${FOCUS} w-full rounded-xl ${INNER} px-3 py-2`}
                          defaultValue={course[key] ?? ""}
                          placeholder={["Avant", "Pendant", "Après"][i]}
                          onBlur={(e) => void patchCourse({ [key]: e.target.value })}
                        />
                      ),
                    )}
                  </div>
                ) : (
                  <input
                    className={`${FOCUS} mt-3 w-full rounded-xl ${INNER} px-3 py-2`}
                    defaultValue={
                      editField === "trainer" ? course.trainer_name ?? "" : course.handicap_referent ?? ""
                    }
                    onBlur={(e) =>
                      void patchCourse(
                        editField === "trainer"
                          ? { trainer_name: e.target.value }
                          : { handicap_referent: e.target.value },
                      )
                    }
                  />
                )}
              </section>
            ) : null}
          </div>
          <div className="space-y-4">
            <QualiopiChecklist criteria={criteria} onComplete={completeCriterion} />
            <section className={CARD}>
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold">Tarifs</h2>
                <button type="button" className={LINK} onClick={() => setTab("tarif")}>
                  Modifier
                </button>
              </div>
              <dl className="mt-3 space-y-2">
                <div className="flex justify-between">
                  <dt className="text-[#8F98B8]">Intra (groupe)</dt>
                  <dd className="font-extrabold">
                    {course.intra_price != null ? `${formatPriceHt(course.intra_price)} HT` : "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#8F98B8]">Inter (par personne)</dt>
                  <dd className="font-extrabold">
                    {course.inter_price != null ? `${formatPriceHt(course.inter_price)} HT` : "—"}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[12.5px] text-[#8F98B8]">
                Indicatif : le devis final dépend des formateurs retenus.
              </p>
            </section>
            <MiniPlanning
              slots={sessionPlan}
              sections={structure}
              onOpenDetail={() => setTab("planning")}
            />
          </div>
        </div>
      ) : null}

      {tab === "programme" ? (
        <div className="space-y-3">
          <div className={`${CARD} flex flex-col gap-3 min-[900px]:flex-row min-[900px]:items-center`}>
            <p className="text-[#6BE39B]">
              ● {saveState === "saving" ? "Enregistrement…" : "Enregistré automatiquement"}
            </p>
            {stale ? (
              <>
                <p className="flex-1 text-[#8F98B8]">
                  Le programme a changé : {organizationName} voit encore l’ancienne version.
                </p>
                <button
                  type="button"
                  className={`${FOCUS} rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]`}
                  onClick={() => void proposeToClient()}
                >
                  Renvoyer la proposition au client
                </button>
              </>
            ) : (
              <p className="text-[#8F98B8]">Les modifications sont enregistrées dans Byound.</p>
            )}
          </div>
          <div className="min-[1200px]:hidden">
            <label className="text-[#8F98B8]">Section</label>
            <select
              className={`${FOCUS} mt-1 w-full rounded-xl ${INNER} px-3 py-2`}
              value={selected?.id ?? ""}
              onChange={(e) => setSelectedSectionId(e.target.value)}
            >
              {structure.map((section, index) => (
                <option key={section.id} value={section.id}>
                  {index + 1}. {section.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 min-[1200px]:grid-cols-[320px_1fr]">
            <div className="hidden min-[1200px]:block min-[1200px]:sticky min-[1200px]:top-4 min-[1200px]:self-start">
              <ProgramOutline
                sections={structure}
                selectedId={selected?.id ?? null}
                onSelect={setSelectedSectionId}
                onReorder={(a, b) => onStructureChange(reorderSections(structure, a, b))}
                onAddSection={() => {
                  const next = addSection(structure);
                  onStructureChange(next);
                  setSelectedSectionId(next[next.length - 1]!.id);
                }}
                onAi={() => {
                  if (window.confirm("Byound AI régénère tout le programme. Continuer ?")) {
                    void regenerate();
                  }
                }}
                aiGenerating={generating}
              />
            </div>
            {selected ? (
              <SectionEditor
                section={selected}
                sectionIndex={Math.max(0, selectedIndex)}
                dayTag={sectionDayTag(Math.max(0, selectedIndex), sessionPlan)}
                onPatch={(patch) =>
                  onStructureChange(patchSection(structure, selected.id, patch))
                }
                onDuplicate={() => onStructureChange(duplicateSection(structure, selected))}
                onDelete={() => {
                  const next = removeSection(structure, selected.id);
                  onStructureChange(next);
                  setSelectedSectionId(next[0]?.id ?? null);
                }}
                onImprove={() => {
                  if (window.confirm("Byound AI régénère tout le programme (pas seulement cette section). Continuer ?")) {
                    void regenerate();
                  }
                }}
                improving={generating}
                onReorderChapters={(a, b) =>
                  onStructureChange(reorderChapters(structure, selected.id, a, b))
                }
                onReorderSubs={(chapterId, a, b) =>
                  onStructureChange(reorderSubchapters(structure, selected.id, chapterId, a, b))
                }
                onPatchChapter={(chapterId, title) =>
                  onStructureChange(patchChapter(structure, selected.id, chapterId, { title }))
                }
                onDuplicateChapter={(chapterId) => {
                  const chapter = selected.chapters.find((c) => c.id === chapterId);
                  if (chapter) onStructureChange(duplicateChapter(structure, selected.id, chapter));
                }}
                onRemoveChapter={(chapterId) => {
                  if (window.confirm("Supprimer ce chapitre ?")) {
                    onStructureChange(removeChapter(structure, selected.id, chapterId));
                  }
                }}
                onAddChapter={() => onStructureChange(addChapter(structure, selected.id))}
                onAddSub={(chapterId) =>
                  onStructureChange(addSubchapter(structure, selected.id, chapterId))
                }
                onPatchSub={(chapterId, subId, title) =>
                  onStructureChange(patchSubchapter(structure, selected.id, chapterId, subId, title))
                }
                onRemoveSub={(chapterId, subId) =>
                  onStructureChange(removeSubchapter(structure, selected.id, chapterId, subId))
                }
              />
            ) : (
              <section className={CARD}>
                <p className="text-[#8F98B8]">Aucune section. Ajoutez-en une ou lancez Byound AI.</p>
              </section>
            )}
          </div>
        </div>
      ) : null}

      {tab === "planning" ? (
        <section className={CARD}>
          <h2 className="text-[16px] font-extrabold">Planning</h2>
          <div className="mt-4 space-y-2">
            {[...new Set(sessionPlan.map((s) => s.day))].map((day) => (
              <div key={day} className="grid gap-2 min-[800px]:grid-cols-[70px_1fr_1fr]">
                <p className="pt-3 font-semibold text-[#8F98B8]">Jour {day}</p>
                {(["matin", "apres_midi"] as const).map((part) => {
                  const slot = sessionPlan.find((s) => s.day === day && s.part === part);
                  return (
                    <div key={part} className={`${INNER} min-h-[88px] p-3`}>
                      <p className="text-[12px] text-[#8F98B8]">
                        {part === "matin" ? "Matin" : "Après-midi"}
                      </p>
                      <div className="mt-2 space-y-2">
                        {(slot?.sections ?? []).map((section, local) => {
                          const idx = slot?.sectionIndexes[local] ?? 0;
                          const c = countProgram([section]);
                          return (
                            <article
                              key={`${section.id}-${part}`}
                              className="rounded-xl px-3 py-2"
                              style={{ background: `${sectionColor(idx)}22`, borderLeft: `3px solid ${sectionColor(idx)}` }}
                            >
                              <p className="text-[12px] font-semibold" style={{ color: sectionColor(idx) }}>
                                Section {idx + 1} · {section.title}
                              </p>
                              <p className="text-[12px] text-[#8F98B8]">
                                {c.chapters} chapitres · {c.subchapters} sous-chapitres
                              </p>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "tarif" ? (
        <div className="grid gap-4 min-[900px]:grid-cols-2">
          <section className={CARD}>
            <h2 className="text-[16px] font-extrabold">Tarifs indicatifs</h2>
            <label className="mt-4 block text-[#8F98B8]">Intra (groupe) HT</label>
            <input
              className={`${FOCUS} mt-1 w-full rounded-xl ${INNER} px-3 py-2`}
              defaultValue={course.intra_price ?? ""}
              onBlur={(e) => void patchCourse({ intra_price: e.target.value })}
            />
            <label className="mt-3 block text-[#8F98B8]">Inter (par personne) HT</label>
            <input
              className={`${FOCUS} mt-1 w-full rounded-xl ${INNER} px-3 py-2`}
              defaultValue={course.inter_price ?? ""}
              onBlur={(e) => void patchCourse({ inter_price: e.target.value })}
            />
            <p className="mt-3 text-[12.5px] text-[#8F98B8]">
              Indicatif : le devis final dépend des formateurs retenus.
            </p>
          </section>
          <section className={CARD}>
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-extrabold">Devis liés</h2>
              <button
                type="button"
                className={`${FOCUS} rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#0A0F1E]`}
                onClick={() => setQuoteOpen(true)}
              >
                Créer un devis
              </button>
            </div>
            {quotes.filter((q) => q.trainingCourseId === course.id).length ===
            0 ? (
              <p className="mt-4 text-[#8F98B8]">Aucun devis pour cette formation.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {quotes
                  .filter((q) => q.trainingCourseId === course.id)
                  .map((q) => (
                    <li key={q.dossierId} className={`${INNER} px-3 py-2`}>
                      <p className="font-semibold">{q.quoteNumber || "Devis"} · {q.courseTitle}</p>
                      <p className="text-[#8F98B8]">{formatEuro(q.amountHtCents)} HT</p>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {tab === "historique" ? (
        <section className={CARD}>
          <h2 className="text-[16px] font-extrabold">Historique</h2>
          {history.length === 0 ? (
            <p className="mt-3 text-[#8F98B8]">Aucun événement pour le moment.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {history.map((item) => (
                <li key={item.id} className="border-l border-[#1E2747] pl-4">
                  <p className="font-semibold text-[#EEF0F8]">{item.title}</p>
                  <p className="text-[12.5px] text-[#8F98B8]">
                    {item.date
                      ? new Date(item.date).toLocaleString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                    {item.person ? ` · ${item.person}` : ""}
                  </p>
                  {item.detail ? (
                    <p className="mt-1 whitespace-pre-wrap text-[#8F98B8]">{item.detail}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}

      {requestOpen && course.proposal_change_request ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4">
          <div className={`${CARD} max-w-lg`}>
            <h2 className="text-[16px] font-extrabold">Demande de modification</h2>
            <p className="mt-3 whitespace-pre-wrap text-[#EEF0F8]">{course.proposal_change_request}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={LINK} onClick={() => setRequestOpen(false)}>
                Fermer
              </button>
              <button
                type="button"
                className={`${FOCUS} rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]`}
                onClick={() => {
                  setRequestOpen(false);
                  setTab("programme");
                }}
              >
                Modifier le programme
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewOpen ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-[#F4F4F1]">
          <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0A0F1E] px-4 py-3 text-white">
            <p className="text-sm">Aperçu client (lecture seule)</p>
            <button type="button" className={`${FOCUS} rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#0A0F1E]`} onClick={() => setPreviewOpen(false)}>
              Fermer
            </button>
          </div>
          <div className="mx-auto max-w-5xl px-4 py-6">
            <OrgSurMesureProposalFiche
              course={{ ...course, program_structure: structure }}
              organizationName={organizationName}
              readOnly
            />
          </div>
        </div>
      ) : null}

      {invoiceOpen ? (
        <IssueInvoicePanel
          orgId={organizationId}
          trainingCourseId={course.id}
          onClose={() => setInvoiceOpen(false)}
        />
      ) : null}
      {quoteOpen ? (
        <AccountFormationRequestWizard
          orgId={organizationId}
          orgName={organizationName}
          contactEmail={contactEmail}
          contactName={contactName}
          orgAddress={orgAddress}
          people={people}
          initialCourseId={course.id}
          existingDossierId={linkedDossierId}
          initialParticipantEmails={initialParticipantEmails}
          initialStartDate={preferredDate}
          quoteMode="surmesure"
          onClose={() => setQuoteOpen(false)}
          onDone={(message) => {
            setNotice(message);
            setQuoteOpen(false);
            void reloadQuotes();
          }}
        />
      ) : null}
      {deckOpen ? (
        <AccountSurMesureDeck
          organizationId={organizationId}
          organizationName={organizationName}
          course={{ ...course, program_structure: structure }}
          defaultEmail={contactEmail}
          defaultName={contactName}
          onClose={() => setDeckOpen(false)}
        />
      ) : null}
    </div>
  );
}

function EditableListCard({
  title,
  items,
  numbered,
  editing,
  onEdit,
  onSave,
}: {
  title: string;
  items: string[];
  numbered?: boolean;
  editing: boolean;
  onEdit: () => void;
  onSave: (items: string[]) => Promise<void>;
}) {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  return (
    <section className={CARD}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-extrabold">
          {title} {clean.length ? <span className="text-[#8F98B8]">{clean.length}</span> : null}
        </h2>
        <button type="button" className={LINK} onClick={onEdit}>
          {clean.length ? "Modifier" : "Ajouter"}
        </button>
      </div>
      {editing ? (
        <div className="mt-3">
          <ListEditor items={clean} onSave={onSave} />
        </div>
      ) : clean.length === 0 ? (
        <p className="mt-3 text-[#8F98B8]">Aucun élément</p>
      ) : numbered ? (
        <ol className="mt-3 divide-y divide-[#1E2747]">
          {clean.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-3 py-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#6E5BFF] text-[12px] font-extrabold text-white">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="mt-3 space-y-1">
          {clean.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ChipCard({
  title,
  items,
  editing,
  onEdit,
  onSave,
  emptyLabel,
  tone = "violet",
  nested = false,
}: {
  title: string;
  items: string[];
  editing: boolean;
  onEdit: () => void;
  onSave: (items: string[]) => Promise<void>;
  emptyLabel: string;
  tone?: "violet" | "blue";
  nested?: boolean;
}) {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  const chip =
    tone === "blue"
      ? "bg-[#153056] text-[#8DB8FF]"
      : "bg-[#1A1448] text-[#C9C2FF]";
  return (
    <section className={nested ? "" : CARD}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-extrabold">
          {title} {clean.length ? <span className="text-[#8F98B8]">{clean.length}</span> : null}
        </h2>
        <button type="button" className={LINK} onClick={onEdit}>
          {clean.length ? "Modifier" : "Ajouter"}
        </button>
      </div>
      {editing ? (
        <div className="mt-3">
          <ListEditor items={clean} onSave={onSave} />
        </div>
      ) : clean.length === 0 ? (
        <p className="mt-3 text-[#8F98B8]">{emptyLabel}</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {clean.map((item) => (
            <span key={item} className={`rounded-full px-3 py-1.5 text-[13px] ${chip}`}>
              {item}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function ListEditor({
  items,
  onSave,
}: {
  items: string[];
  onSave: (items: string[]) => Promise<void>;
}) {
  const [text, setText] = useState(items.join("\n"));
  return (
    <div>
      <textarea
        className={`${FOCUS} min-h-[120px] w-full rounded-xl ${INNER} px-3 py-2`}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        type="button"
        className={`${FOCUS} mt-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#0A0F1E]`}
        onClick={() => void onSave(text.split("\n").map((s) => s.trim()).filter(Boolean))}
      >
        Enregistrer
      </button>
    </div>
  );
}

function buildHistory(
  course: SurMesureCourse,
  orgName: string,
  quotes: QuoteToInvoice[],
  activity: ActivityRow[],
) {
  const rows: Array<{ id: string; title: string; date: string; person?: string; detail?: string }> = [];
  if (course.created_at) {
    rows.push({ id: "created", title: "Créée", date: course.created_at });
  }
  if (course.proposed_at) {
    rows.push({ id: "sent", title: "Envoyée au client", date: course.proposed_at });
  }
  if (course.proposal_change_requested_at) {
    rows.push({
      id: "change",
      title: "Modification demandée",
      date: course.proposal_change_requested_at,
      person: orgName,
      detail: course.proposal_change_request ?? undefined,
    });
  }
  if (course.proposal_accepted_at) {
    rows.push({
      id: "accepted",
      title: "Acceptée",
      date: course.proposal_accepted_at,
      person: orgName,
    });
  }
  quotes
    .filter((q) => q.trainingCourseId === course.id)
    .forEach((q) => {
      if (q.devisSentAt) {
        rows.push({
          id: `devis-${q.dossierId}`,
          title: `Devis ${q.quoteNumber || ""}`.trim(),
          date: q.devisSentAt,
        });
      }
      if (q.conventionSentAt) {
        rows.push({
          id: `conv-${q.dossierId}`,
          title: "Convention envoyée",
          date: q.conventionSentAt,
        });
      }
    });
  activity
    .filter((row) => String(row.payload?.course_id ?? "") === course.id || /surmesure|invoice|quote/i.test(String(row.action ?? "")))
    .forEach((row, index) => {
      if (!row.created_at) return;
      rows.push({
        id: `act-${index}`,
        title: String(row.action ?? "Action"),
        date: row.created_at,
      });
    });
  return rows.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || 0);
}
