"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { HrDocument } from "@/components/enterprise/enterprise-employee-entretiens";
import { parseInterviewDetails } from "@/components/enterprise/enterprise-employee-entretiens";
import type { EmployeeMission } from "@/components/enterprise/enterprise-employee-missions";
import {
  computeCareerInterviewDeadlines,
  isCareerInterviewDocument,
  type CareerDeadlineStatus,
} from "@/lib/entreprise/career-interview-deadlines";
import type { EmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { buildLeanFollowContext } from "@/lib/entreprise/follow-lean-context";
import { formationProgress, objectiveProgress } from "@/lib/entreprise/follow-progress";
import { FollowItemDetailModal, type FollowDetailItem } from "@/components/salarie/follow-item-detail-modal";

type FollowItem = EmployeeMission & {
  kind?: "objective" | "mission" | "formation";
  progress_pct?: number | null;
  metric_label?: string | null;
  start_value?: number | null;
  current_value?: number | null;
  target_value?: number | null;
  visible_to_employee?: boolean;
  skill_labels?: string[];
  modules_done?: number | null;
  modules_total?: number | null;
  external_org?: string | null;
  deliverable?: string | null;
  proof_text?: string | null;
  proof_file_path?: string | null;
  proof_file_name?: string | null;
  proof_submitted_at?: string | null;
  difficulty_text?: string | null;
  difficulty_at?: string | null;
};

type FollowEvent = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  occurred_at: string;
  author_label: string | null;
  file_url: string | null;
};

type NoteRow = { id: string; body: string; author: string; created_at: string };

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  to_plan: { bg: "#FFF3E0", color: "#B26A00", label: "À planifier" },
  planned: { bg: "#E8EEFD", color: "#2D5BD7", label: "Planifié" },
  waiting: { bg: "#FFF3E0", color: "#B26A00", label: "En attente" },
  upcoming: { bg: "#F4F4F1", color: "#6B7185", label: "À venir" },
  late: { bg: "#FDECEC", color: "#B42318", label: "En retard" },
};

const KIND_PILL: Record<string, { bg: string; color: string; label: string }> = {
  objective: { bg: "#EEEBFF", color: "#6E5BFF", label: "Objectif" },
  mission: { bg: "#E8EEFD", color: "#2D5BD7", label: "Mission" },
  formation: { bg: "#E6F6EC", color: "#1E8E4E", label: "Formation" },
};

function formatLong(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function EmployeeFollow({
  employeeId,
  firstName,
  fullName,
  hireDate,
  documents,
  missions,
  onMissionsChange,
  formations,
  hasDiagnostics,
  diagnosticPending,
  onPlanInterview,
  onImportInterview,
  onHireDateSaved,
  onPendingChange,
  testResults,
}: {
  employeeId: string;
  firstName: string;
  fullName: string;
  hireDate: string | null;
  documents: HrDocument[];
  missions: EmployeeMission[];
  onMissionsChange: (missions: EmployeeMission[]) => void;
  formations: Array<{ id: string; title: string; progress: number }>;
  hasDiagnostics: boolean;
  diagnosticPending: boolean;
  onPlanInterview: (type?: string) => void;
  onImportInterview: () => void;
  onHireDateSaved?: (value: string) => void;
  onPendingChange?: (count: number) => void;
  testResults?: EmployeeTestResults | null;
}) {
  const name = firstName.trim() || "ce collaborateur";
  const [items, setItems] = useState<FollowItem[]>(missions as FollowItem[]);
  const [events, setEvents] = useState<FollowEvent[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [canManageNotes, setCanManageNotes] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [prepareOpen, setPrepareOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "interview" | "formation" | "mission">("all");
  const [hireDraft, setHireDraft] = useState("");
  const [savingHire, setSavingHire] = useState(false);
  const [openItem, setOpenItem] = useState<FollowItem | null>(null);
  const [thread, setThread] = useState<Array<{
    id: string;
    mission_id?: string;
    kind: string;
    body: string | null;
    help_status: string | null;
    author_label: string | null;
    created_at: string;
  }>>([]);
  const [interviewPrep, setInterviewPrep] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  useEffect(() => {
    setItems(missions as FollowItem[]);
  }, [missions]);

  useEffect(() => {
    void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/items`)
      .then((res) => res.json())
      .then((payload: { items?: FollowItem[] }) => {
        if (payload.items) setItems(payload.items);
      })
      .catch(() => undefined);
    void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/events`)
      .then((res) => res.json())
      .then((payload: { items?: FollowEvent[] }) => setEvents(payload.items ?? []))
      .catch(() => undefined);
    void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/thread`)
      .then((res) => res.json())
      .then((payload: { thread?: typeof thread; interview_prep?: string | null }) => {
        setThread(payload.thread ?? []);
        setInterviewPrep(payload.interview_prep ?? null);
      })
      .catch(() => undefined);
    void fetch(`/api/dashboard/entreprise/employees/${employeeId}/notes`)
      .then((res) => res.json())
      .then((payload: { notes?: NoteRow[]; canManage?: boolean }) => {
        setNotes(payload.notes ?? []);
        setCanManageNotes(Boolean(payload.canManage));
      })
      .catch(() => undefined);
  }, [employeeId]);

  const lastProfessional = useMemo(() => {
    return documents
      .filter((doc) => isCareerInterviewDocument(doc) && doc.document_date)
      .sort((a, b) => String(b.document_date).localeCompare(String(a.document_date)))[0]?.document_date ?? null;
  }, [documents]);

  const legal = useMemo(
    () => computeCareerInterviewDeadlines({ hireDate, lastProfessionalDate: lastProfessional }),
    [hireDate, lastProfessional],
  );

  const nextInterview = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return documents
      .filter((doc) => doc.document_date && doc.document_date >= today)
      .sort((a, b) => String(a.document_date).localeCompare(String(b.document_date)))[0] ?? null;
  }, [documents]);

  const todoCards = useMemo(() => {
    const cards: Array<{ key: string; status: string; title: string; bold: string; sub: string; action: string; onClick: () => void }> = [];
    cards.push({
      key: "import",
      status: "to_plan",
      title: "Importer un compte rendu existant",
      bold: "PDF, Word, image ou texte collé",
      sub: "Pour reprendre les entretiens déjà faits et lancer le plan d'action",
      action: "Importer",
      onClick: onImportInterview,
    });
    const nextLegal = legal.items.find((item) => item.key === "next_parcours");
    if (nextLegal && (nextLegal.status === "to_plan" || nextLegal.status === "late" || nextLegal.status === "upcoming")) {
      cards.push({
        key: "parcours",
        status: nextLegal.status === "upcoming" ? "upcoming" : nextLegal.status === "late" ? "late" : "to_plan",
        title: "Entretien de parcours professionnel",
        bold: nextLegal.status === "late" ? `En retard depuis le ${formatLong(nextLegal.date)}` : `À tenir avant le ${formatLong(nextLegal.date)}`,
        sub: legal.periodYears === 4 ? "Tous les 4 ans · depuis le dernier entretien" : `Tous les ${legal.periodYears} ans · accord collectif`,
        action: "Planifier",
        onClick: () => onPlanInterview("entretien_parcours"),
      });
    }
    if (nextInterview) {
      const details = parseInterviewDetails(nextInterview.notes);
      cards.push({
        key: "planned",
        status: "planned",
        title: nextInterview.title,
        bold: [formatLong(nextInterview.document_date), details.time].filter(Boolean).join(" · "),
        sub: details.participants ? `Avec ${details.participants}` : "Support prêt : objectifs, compétences, formations",
        action: "Préparer l'entretien",
        onClick: () => setPrepareOpen(true),
      });
    }
    if (diagnosticPending && !hasDiagnostics) {
      cards.push({
        key: "diag",
        status: "waiting",
        title: "Diagnostic de compétences",
        bold: "pas encore fait",
        sub: "Il alimente le support d'entretien",
        action: `Relancer ${name}`,
        onClick: () => {
          void fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/remind`, { method: "POST" })
            .then(async (res) => {
              const json = (await res.json()) as { error?: string };
              if (!res.ok) throw new Error(json.error ?? "Relance impossible");
              toast.success("Relance enregistrée");
            })
            .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Relance impossible"));
        },
      });
    }
    const openHelp = thread.find((row) => row.help_status === "open");
    if (openHelp) {
      cards.push({
        key: "help",
        status: "waiting",
        title: "Aide demandée",
        bold: openHelp.body || "Difficulté signalée",
        sub: "Visible aussi dans l'objectif concerné",
        action: "Ouvrir",
        onClick: () => {
          const source = items.find((item) => item.id === openHelp.mission_id);
          if (source) setOpenItem(source);
        },
      });
    }
    return cards.slice(0, 4);
  }, [legal, nextInterview, diagnosticPending, hasDiagnostics, name, employeeId, onPlanInterview, onImportInterview, thread, items]);

  useEffect(() => {
    onPendingChange?.(todoCards.filter((card) => card.status !== "upcoming").length);
  }, [todoCards, onPendingChange]);

  const unified = useMemo(() => {
    const fromItems = items.map((item) => {
      const kind = item.kind ?? "mission";
      const progress =
        kind === "objective"
          ? objectiveProgress(item.start_value ?? null, item.current_value ?? item.progress_pct ?? null, item.target_value ?? null)
          : kind === "formation"
            ? formationProgress(item.modules_done ?? null, item.modules_total ?? null) ?? item.progress_pct ?? null
            : item.progress_pct ?? (item.status === "completed" ? 100 : 40);
      return {
        id: item.id,
        kind,
        title: item.title,
        sub:
          kind === "objective"
            ? `Objectif · ${item.current_value ?? "—"} en moyenne`
            : kind === "formation"
              ? `Formation · ${item.modules_done ?? 0} modules sur ${item.modules_total ?? "?"}`
              : `Mission · ${item.description ?? "en cours"}`,
        progress: progress ?? 0,
      };
    });
    const fromFormations = formations.map((row) => ({
      id: `f-${row.id}`,
      kind: "formation" as const,
      title: row.title,
      sub: "Formation · catalogue",
      progress: Math.round(row.progress),
    }));
    return [...fromItems, ...fromFormations];
  }, [items, formations]);

  const history = useMemo(() => {
    const fromDocs = documents.map((doc) => ({
      id: doc.id,
      kind: "interview",
      occurred_at: doc.document_date || doc.created_at,
      title: doc.title,
      description: parseInterviewDetails(doc.notes).extra_notes || parseInterviewDetails(doc.notes).hr_feedback || "",
      author_label: doc.document_type === "entretien_importe" ? "par import" : "par le manager",
      file_url: doc.file_url
        ? /^https?:\/\//i.test(doc.file_url)
          ? doc.file_url
          : `/api/dashboard/entreprise/employees/${employeeId}/follow/file?docId=${doc.id}`
        : null,
    }));
    const merged = [...events, ...fromDocs].sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)));
    if (filter === "all") return merged;
    if (filter === "interview") return merged.filter((row) => /interview|entretien/i.test(row.kind + row.title));
    if (filter === "formation") return merged.filter((row) => /formation/i.test(row.kind + row.title));
    return merged.filter((row) => /mission|objectif/i.test(row.kind + row.title));
  }, [documents, events, filter, employeeId]);

  const saveHire = async () => {
    if (!hireDraft) return;
    setSavingHire(true);
    try {
      const res = await fetch(`/api/dashboard/entreprise/employees/${employeeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hire_date: hireDraft }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
      onHireDateSaved?.(hireDraft);
      toast.success("Date d'arrivée enregistrée");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible");
    } finally {
      setSavingHire(false);
    }
  };

  const saveNote = async () => {
    if (!noteBody.trim()) return;
    const res = await fetch(`/api/dashboard/entreprise/employees/${employeeId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: noteBody.trim() }),
    });
    const payload = (await res.json()) as { note?: NoteRow; error?: string };
    if (!res.ok || !payload.note) {
      toast.error(payload.error ?? "Impossible d'ajouter la note");
      return;
    }
    setNotes((current) => [payload.note!, ...current]);
    setNoteBody("");
  };

  return (
    <div className="mt-6 space-y-4">
      {!hireDate ? (
        <section className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
          <p className="font-semibold text-[#0B0F1E]">
            Renseigne la date d&apos;arrivée de {name} pour calculer ses échéances
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="date"
              value={hireDraft}
              onChange={(event) => setHireDraft(event.target.value)}
              className="h-11 rounded-full border border-[#E7E6E1] px-4 text-sm"
            />
            <button
              type="button"
              onClick={() => void saveHire()}
              disabled={savingHire || !hireDraft}
              className="h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              Enregistrer
            </button>
          </div>
        </section>
      ) : null}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-xl font-extrabold text-[#0B0F1E]">À faire pour {name}</h2>
          <p className="text-sm text-[#6B7185]">
            {todoCards.filter((card) => card.status !== "upcoming").length} action(s) en attente
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {todoCards.map((card) => {
            const tone = STATUS_STYLE[card.status] ?? STATUS_STYLE.upcoming;
            return (
              <article key={card.key} className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
                <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: tone.bg, color: tone.color }}>
                  {tone.label}
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-[#0B0F1E]">{card.title}</h3>
                <p className="mt-2 text-sm text-[#6B7185]">
                  <strong className="font-semibold text-[#0B0F1E]">{card.bold}</strong>
                </p>
                <p className="mt-1 text-sm text-[#6B7185]">{card.sub}</p>
                <button
                  type="button"
                  onClick={card.onClick}
                  className="mt-4 h-10 rounded-full border border-[#E7E6E1] px-4 text-sm font-semibold text-[#0B0F1E]"
                >
                  {card.action}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0B0F1E]">Objectifs, missions et formations</h2>
              <p className="text-sm text-[#6B7185]">Ce qui a été décidé avec {name}, et où il en est</p>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="h-10 rounded-full bg-[#0B0F1E] px-4 text-sm font-semibold text-white"
            >
              + Ajouter
            </button>
          </div>
          <ul className="mt-5 space-y-5">
            {unified.map((row) => {
              const pill = KIND_PILL[row.kind] ?? KIND_PILL.mission;
              const source = items.find((item) => item.id === row.id);
              const hasProof = Boolean(source?.proof_submitted_at || source?.proof_text || source?.proof_file_name);
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (source) setOpenItem(source);
                    }}
                    className="w-full rounded-2xl text-left transition hover:bg-[#FBFBF8]"
                  >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-[#0B0F1E]">{row.title}</p>
                    <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: pill.bg, color: pill.color }}>
                      {pill.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#6B7185]">{row.sub}</p>
                  {hasProof ? <p className="mt-1 text-xs font-semibold text-[#1E8E4E]">Preuve reçue</p> : null}
                  {source?.difficulty_text || thread.some((row) => row.mission_id === source?.id && row.help_status === "open") ? (
                    <p className="mt-1 text-xs font-semibold text-[#B26A00]">Difficulté signalée</p>
                  ) : null}
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F4F4F1]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.progress}%`,
                        background: row.kind === "formation" ? "#1E8E4E" : row.kind === "mission" ? "#2D5BD7" : "#6E5BFF",
                      }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs font-semibold text-[#6B7185]">{row.progress} %</p>
                  </button>
                </li>
              );
            })}
            {unified.length === 0 ? <p className="text-sm text-[#6B7185]">Rien n&apos;est encore suivi.</p> : null}
          </ul>
        </section>

        <div className="space-y-4">
          <section className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
            <h2 className="text-lg font-extrabold text-[#0B0F1E]">Obligations légales</h2>
            <p className="mt-1 text-sm text-[#6B7185]">
              Calculées depuis l&apos;arrivée{hireDate ? ` (${formatLong(hireDate)})` : ""} et le dernier entretien
            </p>
            {!legal.computable ? (
              <p className="mt-4 text-sm text-[#6B7185]">Renseigne d&apos;abord la date d&apos;arrivée.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {legal.items.map((item) => (
                  <li key={item.key} className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1 h-2.5 w-2.5 rounded-full"
                        style={{
                          background:
                            item.status === "done" ? "#1E8E4E" : item.status === "late" ? "#B42318" : "#C9C6BF",
                        }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0B0F1E]">{item.title}</p>
                        <p className="text-sm text-[#6B7185]">
                          {item.status === "done" ? formatLong(item.date) : `avant le ${formatLong(item.date)}`}
                        </p>
                      </div>
                    </div>
                    <LegalChip status={item.status} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 rounded-2xl bg-[#F4F4F1] px-3 py-2 text-xs leading-relaxed text-[#6B7185]">
              Règles de la loi du 24 octobre 2025 : 1er entretien dans l&apos;année qui suit l&apos;embauche, puis tous
              les {legal.periodYears} ans. Entretien de mi-carrière à 45 ans.
            </p>
          </section>

          {canManageNotes ? (
            <section className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
              <h2 className="text-lg font-extrabold text-[#0B0F1E]">Notes RH</h2>
              <p className="mt-1 text-sm text-[#6B7185]">
                Visibles uniquement par les admins RH, jamais par {name}
              </p>
              <ul className="mt-3 space-y-3">
                {notes.map((note) => (
                  <li key={note.id}>
                    <p className="text-sm text-[#0B0F1E]">« {note.body} »</p>
                    <p className="mt-1 text-xs text-[#6B7185]">
                      {note.author} · {formatLong(note.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
              <input
                value={noteBody}
                onChange={(event) => setNoteBody(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void saveNote();
                }}
                placeholder="Ajouter une note…"
                className="mt-3 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 text-sm"
              />
            </section>
          ) : null}
        </div>
      </div>

      <section className="rounded-[26px] border border-[#E7E6E1] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B0F1E]">Historique du suivi</h2>
            <p className="text-sm text-[#6B7185]">Tout ce qui s&apos;est passé avec {name}, au même endroit</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onImportInterview}
              className="h-9 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white"
            >
              Importer un CR
            </button>
          <div className="flex flex-wrap gap-1 rounded-full bg-[#F4F4F1] p-1">
            {[
              ["all", "Tout"],
              ["interview", "Entretiens"],
              ["formation", "Formations"],
              ["mission", "Missions"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id as typeof filter)}
                className={`h-9 rounded-full px-3 text-sm font-semibold ${filter === id ? "bg-[#0B0F1E] text-white" : "text-[#6B7185]"}`}
              >
                {label}
              </button>
            ))}
          </div>
          </div>
        </div>
        {history.length === 0 ? (
          <div className="mt-8 rounded-[24px] bg-[#F4F4F1] px-6 py-10 text-center">
            <p className="text-lg font-extrabold text-[#0B0F1E]">
              Vous avez déjà fait des entretiens avec {name} ?
            </p>
            <p className="mt-2 text-sm text-[#6B7185]">Importez-les pour reprendre le fil.</p>
            <button
              type="button"
              onClick={onImportInterview}
              className="mt-4 h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white"
            >
              Importer un entretien passé
            </button>
          </div>
        ) : (
          <ul className="mt-5 space-y-4">
            {history.map((row) => (
              <li key={row.id} className="flex gap-4 border-t border-[#F1EFE9] pt-4 first:border-t-0 first:pt-0">
                <p className="w-28 shrink-0 text-sm text-[#6B7185]">{formatLong(row.occurred_at)}</p>
                <div>
                  <p className="font-semibold text-[#0B0F1E]">{row.title}</p>
                  {row.description ? <p className="mt-1 text-sm text-[#6B7185]">{row.description}</p> : null}
                  <p className="mt-1 text-xs text-[#6B7185]">{row.author_label}</p>
                  {row.file_url ? (
                    <a href={row.file_url} className="mt-1 inline-block text-xs font-semibold text-[#6E5BFF]">
                      Compte rendu PDF
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {openItem ? (
        <FollowItemDetailModal
          item={openItem as FollowDetailItem}
          lean={buildLeanFollowContext(testResults ?? null, openItem)}
          mode="rh"
          employeeId={employeeId}
          onClose={() => setOpenItem(null)}
        />
      ) : null}
      {prepareOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-auto rounded-[26px] bg-white p-6">
            <h2 className="text-lg font-extrabold">Support d&apos;entretien — {name}</h2>
            {interviewPrep ? (
              <div className="mt-4 rounded-2xl bg-[#F4F4F1] px-4 py-3 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7185]">Note de préparation du collaborateur</p>
                <p className="mt-1 whitespace-pre-wrap">{interviewPrep}</p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#6B7185]">Pas encore de note de préparation.</p>
            )}
            <ul className="mt-4 space-y-2 text-sm">
              {unified.map((row) => (
                <li key={row.id}>
                  {row.title} · {row.progress} %
                </li>
              ))}
              {unified.length === 0 ? <li>Aucun objectif en cours.</li> : null}
            </ul>
            <button type="button" onClick={() => setPrepareOpen(false)} className="mt-5 h-11 rounded-full bg-[#0B0F1E] px-4 text-sm font-semibold text-white">
              Fermer
            </button>
          </div>
        </div>
      ) : null}
      {addOpen ? (
        <AddFollowModal
          employeeId={employeeId}
          firstName={name}
          documents={documents}
          onClose={() => setAddOpen(false)}
          onCreated={(item) => {
            setItems((current) => [item, ...current]);
            onMissionsChange([item, ...items]);
            setAddOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function LegalChip({ status }: { status: CareerDeadlineStatus }) {
  const map = {
    done: { bg: "#E6F6EC", color: "#1E8E4E", label: "Fait" },
    to_plan: { bg: "#FFF3E0", color: "#B26A00", label: "À planifier" },
    late: { bg: "#FDECEC", color: "#B42318", label: "En retard" },
    upcoming: { bg: "#F4F4F1", color: "#6B7185", label: "À venir" },
  } as const;
  const tone = map[status];
  return (
    <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: tone.bg, color: tone.color }}>
      {tone.label}
    </span>
  );
}

function AddFollowModal({
  employeeId,
  firstName,
  documents,
  onClose,
  onCreated,
}: {
  employeeId: string;
  firstName: string;
  documents: HrDocument[];
  onClose: () => void;
  onCreated: (item: FollowItem) => void;
}) {
  const [kind, setKind] = useState<"objective" | "mission" | "formation">("objective");
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState("");
  const [startValue, setStartValue] = useState("");
  const [target, setTarget] = useState("");
  const [due, setDue] = useState("");
  const [description, setDescription] = useState("");
  const [why, setWhy] = useState("");
  const [deliverable, setDeliverable] = useState("");
  const [visible, setVisible] = useState(true);
  const [checkpoint, setCheckpoint] = useState(true);
  const [saving, setSaving] = useState(false);
  const [interviewId, setInterviewId] = useState("");

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/dashboard/entreprise/employees/${employeeId}/follow/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          metric_label: metric || null,
          start_value: startValue ? Number(startValue) : 0,
          current_value: startValue ? Number(startValue) : 0,
          target_value: target ? Number(target) : null,
          due_date: due || null,
          description: description || null,
          deliverable: deliverable || null,
          manager_why: why || null,
          visible_to_employee: visible,
          checkpoint_months: checkpoint ? 3 : null,
          decided_at_interview_id: interviewId || null,
        }),
      });
      const json = (await res.json()) as { item?: FollowItem; error?: string };
      if (!res.ok || !json.item) throw new Error(json.error ?? "Création impossible");
      onCreated(json.item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Création impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-[28px] bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-[#0B0F1E]">Ajouter pour {firstName}</h2>
            <p className="mt-1 text-sm text-[#6B7185]">Un objectif, une mission ou une formation à suivre</p>
          </div>
          <button type="button" onClick={onClose} className="text-[#6B7185]">
            ×
          </button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(
            [
              ["objective", "Objectif", "Un résultat à atteindre"],
              ["mission", "Mission", "Un travail à réaliser"],
              ["formation", "Formation", "Du catalogue ou externe"],
            ] as const
          ).map(([id, label, hint]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={`rounded-2xl border px-3 py-3 text-left ${kind === id ? "border-[#6E5BFF] bg-[#F4F1FF]" : "border-[#E7E6E1]"}`}
            >
              <p className="text-sm font-extrabold">{label}</p>
              <p className="mt-1 text-xs text-[#6B7185]">{hint}</p>
            </button>
          ))}
        </div>
        <label className="mt-4 block text-sm font-semibold">
          {kind === "objective" ? "Objectif" : kind === "mission" ? "Mission" : "Formation"} *
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal" />
        </label>
        {kind === "objective" ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">
              Comment on le mesure
              <input value={metric} onChange={(e) => setMetric(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal" />
            </label>
            <label className="text-sm font-semibold">
              Point de départ
              <input value={startValue} onChange={(e) => setStartValue(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal" />
            </label>
            <label className="text-sm font-semibold">
              Cible *
              <input value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal" />
            </label>
          </div>
        ) : null}
        <textarea
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          placeholder="Pourquoi, selon vous (visible par le collaborateur)"
          className="mt-3 w-full rounded-2xl border border-[#E7E6E1] px-3 py-2 text-sm"
          rows={2}
        />
        {kind === "mission" ? (
          <>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="mt-3 w-full rounded-2xl border border-[#E7E6E1] px-3 py-2 text-sm" rows={2} />
            <input value={deliverable} onChange={(e) => setDeliverable(e.target.value)} placeholder="Livrable" className="mt-3 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 text-sm" />
          </>
        ) : null}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Échéance {kind !== "formation" ? "*" : ""}
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal" />
          </label>
          <label className="text-sm font-semibold">
            Décidé lors de
            <select value={interviewId} onChange={(e) => setInterviewId(e.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#E7E6E1] px-3 font-normal">
              <option value="">—</option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="mt-4 flex items-start justify-between gap-3 rounded-2xl bg-[#F4F4F1] px-4 py-3 text-sm">
          <span>
            <strong>Visible par {firstName} dans son espace</strong>
            <span className="mt-1 block text-[#6B7185]">Il voit l&apos;objectif, sa progression et peut la mettre à jour</span>
          </span>
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        </label>
        <label className="mt-2 flex items-start justify-between gap-3 rounded-2xl bg-[#F4F4F1] px-4 py-3 text-sm">
          <span>
            <strong>Point d&apos;étape automatique</strong>
            <span className="mt-1 block text-[#6B7185]">Rappel au manager et à {firstName} tous les 3 mois</span>
          </span>
          <input type="checkbox" checked={checkpoint} onChange={(e) => setCheckpoint(e.target.checked)} />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-11 rounded-full px-4 text-sm font-semibold">
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !title.trim() || (kind === "objective" && !target) || (kind !== "formation" && !due)}
            className="h-11 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {kind === "objective" ? "Ajouter l'objectif" : kind === "mission" ? "Ajouter la mission" : "Ajouter la formation"}
          </button>
        </div>
      </div>
    </div>
  );
}
