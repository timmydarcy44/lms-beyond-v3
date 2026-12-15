"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Brain, Calendar, ClipboardList, Eye, FolderOpen, ListChecks, Mail, NotebookPen } from "lucide-react";
import { CfaFicheTestsPanel } from "@/components/control/cfa-fiche-tests-panel";
import { Manrope } from "next/font/google";

import { CfaInterviewGuideForm } from "@/components/control/cfa-interview-guide";
import { CfaJuryChallengePanel } from "@/components/control/cfa-jury-challenge-panel";
import { CfaPersonRegister } from "@/components/control/cfa-person-register";
import { computeAdmissionEligibility } from "@/lib/cfa/admission-eligibility";
import { isResponseComplete } from "@/lib/cfa/admission-challenge";
import {
  ADMISSION_STAGES,
  admissionStageFromApplication,
  dbStatusForStage,
  type AdmissionStageId,
} from "@/lib/cfa/admission-stages";
import { formatPersonName } from "@/lib/cfa/format-org-name";
import { prefillFromParcours } from "@/lib/cfa/inscription-prefill";
import { CFA_LEAD_SOURCES, getCfaLeadSourceLabel } from "@/lib/cfa/lead-sources";
import {
  getCfaSpecializationLabel,
  listPrivateFiles,
  type CfaApplication,
  type CfaApplicationStatus,
} from "@/lib/cfa-applications";

const manrope = Manrope({ subsets: ["latin"] });

const BYOUND_COMPANY_EXCLUSIONS = [/byound/i, /byound business/i, /byound school/i];

function isExcludedCompany(name: string) {
  const n = name.trim();
  if (!n) return true;
  if (BYOUND_COMPANY_EXCLUSIONS.some((re) => re.test(n))) return true;
  if (/\btest\b/i.test(n) || /@byound\.test/i.test(n)) return true;
  return false;
}

const CERFA_FIELDS = [
  ["lastName", "Nom"],
  ["birthName", "Nom de naissance"],
  ["firstNames", "Prénom(s)"],
  ["sex", "Sexe"],
  ["birthDate", "Date de naissance"],
  ["birthCity", "Commune de naissance"],
  ["birthDepartment", "Département de naissance"],
  ["nationality", "Nationalité"],
  ["address", "Adresse"],
  ["phone", "Téléphone"],
  ["email", "E-mail"],
  ["socialSecurityNumber", "Numéro de sécurité sociale"],
  ["priorSituation", "Situation avant le contrat"],
  ["lastClass", "Dernière classe suivie"],
  ["highestDiploma", "Diplôme le plus élevé"],
  ["rqth", "RQTH"],
  ["highLevelAthlete", "Sportif de haut niveau"],
] as const;

const DOCS = [
  ["cv", "CV", "PDF ou Word"],
  ["identity", "Pièce d'identité", "CNI ou passeport, recto verso"],
  ["transcript", "Relevé de notes", "Un fichier par relevé"],
  ["attestation", "Attestation de réussite", "Si le diplôme n’est pas encore édité"],
  ["diploma", "Diplôme", "Un fichier par diplôme"],
  ["social_security", "Carte Vitale", "Attestation de droits ou carte"],
] as const;

const DOC_ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/*";
const MAX_DOC_BYTES = 50 * 1024 * 1024;

async function uploadStaffDocument(params: {
  applicationId: string;
  file: File;
  kind?: string;
  label: string;
}): Promise<string | null> {
  if (params.file.size > MAX_DOC_BYTES) return "50 Mo maximum.";
  const prepareRes = await fetch("/api/super/cfa/admis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "prepare",
      id: params.applicationId,
      kind: params.kind ?? "",
      label: params.label,
      fileName: params.file.name,
      fileSize: params.file.size,
      fileType: params.file.type,
    }),
  });
  const prepare = (await prepareRes.json().catch(() => ({}))) as {
    error?: string;
    signedUrl?: string;
    token?: string;
    path?: string;
    mime?: string;
  };
  if (!prepareRes.ok || !prepare.signedUrl || !prepare.path) {
    return prepare.error || "Préparation de l’upload impossible.";
  }
  const mime = prepare.mime || params.file.type || "application/pdf";
  const put = await fetch(prepare.signedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": mime,
      ...(prepare.token ? { Authorization: `Bearer ${prepare.token}` } : {}),
    },
    body: params.file,
  });
  if (!put.ok) {
    const detail = await put.text().catch(() => "");
    return detail
      ? `Envoi impossible (${put.status}). ${detail.slice(0, 160)}`
      : `Envoi impossible (${put.status}).`;
  }
  const completeRes = await fetch("/api/super/cfa/admis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "complete",
      id: params.applicationId,
      kind: params.kind ?? "",
      label: params.label,
      fileName: params.file.name,
      fileSize: params.file.size,
      fileType: mime,
      path: prepare.path,
    }),
  });
  const complete = (await completeRes.json().catch(() => ({}))) as { error?: string };
  if (!completeRes.ok) return complete.error || "Enregistrement impossible.";
  return null;
}

const SEX_OPTIONS = ["Masculin", "Féminin"];
const NATIONALITY_OPTIONS = ["Française", "Union européenne", "Hors Union européenne"];
const SITUATION_OPTIONS = ["Scolaire", "Étudiant", "Apprenti", "Salarié", "Demandeur d'emploi", "Inactif"];
const CLASS_OPTIONS = ["Seconde", "Première", "Terminale", "BTS", "Licence", "Master", "Autre"];
const DIPLOMA_OPTIONS = ["Aucun", "CAP / BEP", "Baccalauréat", "Bac+2", "Bac+3 ou plus"];
const YES_NO = ["Oui", "Non"];
const FIELD = "mt-1 h-11 w-full rounded-2xl border border-[#1E2848] bg-[#0B1122] px-3 text-sm text-[#EEF1F8]";

function rqthAdmissionLabel(value: string | null | undefined) {
  if (value === "yes" || value === "Oui") return "Oui";
  if (value === "no" || value === "Non") return "Non";
  if (value === "prefer_not") return "Préfère ne pas dire";
  return "Non déclaré";
}

function accommodationLabel(value: boolean | null | undefined) {
  if (value === true) return "Oui";
  if (value === false) return "Non";
  return "Non déclaré";
}

function Segments({ filled, total, color }: { filled: number; total: number; color: string }) {
  return (
    <span className="mt-2 flex gap-0.5" aria-hidden>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className="h-1.5 flex-1 rounded-full" style={{ background: index < filled ? color : "#1E2848" }} />
      ))}
    </span>
  );
}

function withCurrent(options: string[], current: string) {
  const value = current.trim();
  return value && !options.includes(value) ? [value, ...options] : options;
}

function maskNss(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 4) return "•".repeat(Math.max(value.length, 8));
  return `${digits.slice(0, 1)} ** ** ** *** *** ${digits.slice(-2)}`;
}

function SectionHead({
  step,
  title,
  explain,
  pill,
  color,
  soft,
  icon,
  action,
  expanded,
  onToggle,
}: {
  step: string;
  title: string;
  explain: string;
  pill: string;
  color: string;
  soft: string;
  icon: ReactNode;
  action?: ReactNode;
  expanded?: boolean;
  onToggle?: () => void;
}) {
  const ink = color === "#E7A92C" || color === "#14A37F" ? "#04140C" : "#FFFFFF";
  return (
    <header className="-mx-5 -mt-5 mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[#1A2340] px-5 py-4" style={{ background: `linear-gradient(90deg, ${color}2E, transparent 75%)` }}>
      <div className="flex gap-3">
        <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px]" style={{ background: color, color: ink }}>{icon}</span>
        <div>
          <p className="text-xs font-extrabold" style={{ color: soft }}>{step}</p>
          <h2 className="text-xl font-extrabold">{title}</h2>
          <p className="text-xs text-[#AEB6CC]">{explain}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {action}
        {onToggle ? (
          <button type="button" aria-expanded={expanded !== false} onClick={onToggle} className="rounded-full border border-[#26304F] px-3 py-1 text-xs font-semibold">
            {expanded === false ? "Déplier" : "Replier"}
          </button>
        ) : null}
        <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: `${color}24`, color: soft }}>{pill}</span>
      </div>
    </header>
  );
}

function initialsOf(value: string) {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "•";
}

type Company = { id: string; company_name: string; siret: string | null; city: string | null; company_address: string | null; apprenticeCount: number };
type Tutor = { id: string; company_id: string; user_id: string | null; first_name: string; last_name: string; email: string; job_title: string | null; invited_at: string | null; last_code_sent_at: string | null; activated_at: string | null; apprenticeCount: number };
type Placement = { id: string; company_id: string; tutor_id: string | null; status: string; started_at: string | null; ended_at: string | null };

function ageLabel(application: CfaApplication, cerfa: Record<string, string>) {
  const birth =
    cerfa.birthDate ||
    (application as { birth_date?: string | null }).birth_date ||
    "";
  if (!birth) return null;
  const date = new Date(birth);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const month = now.getMonth() - date.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < date.getDate())) age -= 1;
  if (age >= 0 && age < 120) return `${age} ans`;
  return null;
}

function diplomaPill(application: CfaApplication) {
  const parcours = (application.parcours ?? {}) as { diploma?: string; diplomaYear?: string };
  const map: Record<string, string> = {
    brevet: "Brevet",
    cap_bep: "CAP / BEP",
    bac_general: "Bac général",
    bac_techno: "Bac techno",
    bac_pro: "Bac pro",
    bac_plus_1: "Bac+1",
    bac_plus_2: "Bac+2",
    bac_plus_3: "Bac+3 et plus",
    aucun: "Aucun diplôme",
  };
  if (parcours.diploma && map[parcours.diploma]) {
    return parcours.diplomaYear
      ? `${map[parcours.diploma]} · ${parcours.diplomaYear}`
      : map[parcours.diploma];
  }
  const edu = (application.education_level || "").trim();
  if (!edu || /bac en cours/i.test(edu)) return null;
  return edu;
}

function createdLabel(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function FicheApprenant({ id }: { id: string }) {
  const router = useRouter();
  const [application, setApplication] = useState<CfaApplication | null>(null);
  const [cerfa, setCerfa] = useState<Record<string, string>>({});
  const [companies, setCompanies] = useState<Company[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [profileSends, setProfileSends] = useState<Array<{ id: string; companyName: string; sent_at: string; response: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");
  const [companyQuery, setCompanyQuery] = useState("");
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showTutorForm, setShowTutorForm] = useState(false);
  const [companyDraft, setCompanyDraft] = useState({ name: "", siret: "", city: "" });
  const [tutorDraft, setTutorDraft] = useState({ firstName: "", lastName: "", email: "", jobTitle: "" });
  const [confirmAdmit, setConfirmAdmit] = useState(false);
  const [forceAdmit, setForceAdmit] = useState(false);
  const [admitBusy, setAdmitBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pickingCompany, setPickingCompany] = useState(false);
  const [pickingTutor, setPickingTutor] = useState(false);
  const [pendingTutorId, setPendingTutorId] = useState("");
  const [showNss, setShowNss] = useState(false);
  const [showRqth, setShowRqth] = useState(false);
  const [refuseKind, setRefuseKind] = useState("");
  const [refuseNote, setRefuseNote] = useState("");
  const [addressHits, setAddressHits] = useState<string[]>([]);
  const [visibleSection, setVisibleSection] = useState("entreprise");
  const [editingInterview, setEditingInterview] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [feeMethod, setFeeMethod] = useState("cheque");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkQuery, setLinkQuery] = useState("");
  const [linkHits, setLinkHits] = useState<Array<{ id: string; firstName: string; lastName: string; email: string; phone: string; sameName: boolean; samePhone: boolean; linkedElsewhere: boolean }>>([]);
  const [linkPending, setLinkPending] = useState<{ id: string; label: string } | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    entreprise: true,
    candidature: true,
    inscription: true,
    documents: true,
    tests: true,
    suivi: true,
  });
  const [saveHint, setSaveHint] = useState("");
  const [curricula, setCurricula] = useState<Array<{ id: string; name: string; code?: string | null }>>([]);
  const [curriculumBusy, setCurriculumBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [positionnement, setPositionnement] = useState<{
    completed: boolean;
    sent: boolean;
    hasCurriculum: boolean;
    hasTemplate: boolean;
    curriculumName: string;
    error?: string;
  } | null>(null);
  const [positionnementSending, setPositionnementSending] = useState(false);
  const [positionnementNonce, setPositionnementNonce] = useState(0);
  const loadedCerfa = useRef("");

  async function load(quiet = false) {
    if (!quiet) setLoading(true);
    setMessage("");
    try {
      const [boardRes, placeRes, cursusRes, posRes] = await Promise.all([
        fetch("/api/super-admin/crm/cfa", { cache: "no-store" }),
        fetch(`/api/super-admin/crm/cfa/placements?applicationId=${encodeURIComponent(id)}`, { cache: "no-store" }),
        fetch("/api/super/cfa/cursus", { cache: "no-store" }),
        fetch(`/api/super/cfa/apprenants/${encodeURIComponent(id)}/positionnement`, { cache: "no-store" }),
      ]);
      const board = await boardRes.json();
      const place = await placeRes.json();
      const cursusJson = await cursusRes.json().catch(() => ({}));
      if (!boardRes.ok) throw new Error(board.error || "Chargement impossible");
      if (!placeRes.ok) throw new Error(place.error || "Rattachements indisponibles");
      const found = ((board.applications ?? []) as CfaApplication[]).find((item) => item.id === id) ?? null;
      setApplication(found);
      setCompanies(place.companies ?? []);
      setTutors(place.tutors ?? []);
      setPlacements(place.placements ?? []);
      setProfileSends(place.profileSends ?? []);
      if (cursusRes.ok && Array.isArray(cursusJson.curricula)) {
        setCurricula(cursusJson.curricula);
      }
      const posJson = await posRes.json().catch(() => ({}));
      if (posRes.ok) {
        setPositionnement({
          completed: Boolean(posJson.completed),
          sent: Boolean(posJson.sent),
          hasCurriculum: Boolean(posJson.hasCurriculum),
          hasTemplate: Boolean(posJson.hasTemplate),
          curriculumName: String(posJson.curriculumName ?? ""),
          error: posJson.error ? String(posJson.error) : undefined,
        });
      } else {
        setPositionnement({
          completed: false,
          sent: false,
          hasCurriculum: false,
          hasTemplate: false,
          curriculumName: "",
          error: String(posJson.error ?? "Positionnement indisponible"),
        });
      }
      const stored = found?.cerfa_data ?? {};
      const next: Record<string, string> = {};
      for (const [key] of CERFA_FIELDS) next[key] = stored[key] ?? "";
      next.socialSecurityNumberMask = stored.socialSecurityNumberMask ?? "";
      next.rqth = "";
      next.rqthPresent = stored.rqthPresent ? "1" : "";
      if (found) {
        next.lastName = next.lastName || found.last_name;
        next.firstNames = next.firstNames || found.first_name;
        next.email = next.email || found.email;
        next.phone = next.phone || found.phone || "";
        const hints = prefillFromParcours(found.parcours as Record<string, unknown> | null);
        if (!next.highestDiploma && hints.highestDiploma) {
          next.highestDiploma = hints.highestDiploma;
          next._prefill_highestDiploma = "1";
        }
        if (!next.priorSituation && hints.priorSituation) {
          next.priorSituation = hints.priorSituation;
          next._prefill_priorSituation = "1";
        }
        if (!next.lastClass && hints.lastClass) {
          next.lastClass = hints.lastClass;
          next._prefill_lastClass = "1";
        }
        if (!next.birthDate && (found as { birth_date?: string | null }).birth_date) {
          next.birthDate = String((found as { birth_date?: string | null }).birth_date);
        }
      }
      loadedCerfa.current = JSON.stringify(next);
      setShowNss(false);
      setShowRqth(false);
      setCerfa(next);
      setInterviewNotes(found?.interview_notes ?? "");
      setInterviewAt(
        found?.interview_at
          ? new Date(new Date(found.interview_at).getTime() - new Date(found.interview_at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
          : "",
      );
      if (!found) setMessage("Dossier introuvable.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Chargement impossible");
    } finally {
      setLoading(false);
      setBusy(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (loading) return;
    const nodes = ["entreprise", "candidature", "inscription", "documents", "suivi"]
      .map((sectionId) => document.getElementById(sectionId))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current?.target.id) setVisibleSection(current.target.id);
    }, { rootMargin: "-15% 0px -60% 0px", threshold: [0.15, 0.4] });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [loading, id]);

  useEffect(() => {
    if (loading || JSON.stringify(cerfa) === loadedCerfa.current) return;
    setSaveHint("Enregistrement…");
    const timer = window.setTimeout(() => {
      const payload = cerfa;
      void fetch("/api/super-admin/crm/cfa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_cerfa", id, cerfa: payload }),
      }).then((response) => {
        if (response.ok) {
          loadedCerfa.current = JSON.stringify(payload);
          setSaveHint("Enregistré");
        } else setSaveHint("Enregistrement impossible");
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [cerfa, loading, id]);

  const currentPlacement = placements.find((item) => item.status === "active" || item.status === "pending") ?? null;
  const company = companies.find((item) => item.id === currentPlacement?.company_id) ?? null;
  const tutor = tutors.find((item) => item.id === currentPlacement?.tutor_id) ?? null;
  const companyTutors = tutors.filter((item) => item.company_id === company?.id);
  const placed = Boolean(currentPlacement?.status === "active" && tutor);
  const candidateCompanyName = String(
    ((application?.parcours ?? {}) as { companyName?: string }).companyName || "",
  ).trim();
  const visibleCompanies = companies
    .filter((item) => !isExcludedCompany(item.company_name))
    .filter((item) => {
      const query = companyQuery.trim().toLowerCase();
      if (!query) return true;
      return [item.company_name, item.siret, item.city].filter(Boolean).join(" ").toLowerCase().includes(query);
    })
    .sort((a, b) => {
      if (!candidateCompanyName) return 0;
      const aMatch = a.company_name.toLowerCase().includes(candidateCompanyName.toLowerCase());
      const bMatch = b.company_name.toLowerCase().includes(candidateCompanyName.toLowerCase());
      if (aMatch === bMatch) return 0;
      return aMatch ? -1 : 1;
    });

  const feesApplicable = Boolean(
    application &&
      application.financing_path &&
      application.financing_path !== "alternance",
  );

  const filledCerfa = CERFA_FIELDS.filter(([key]) => {
    if (key === "socialSecurityNumber") return Boolean((cerfa[key] ?? "").trim() || cerfa.socialSecurityNumberMask);
    if (key === "rqth") return Boolean((cerfa[key] ?? "").trim() || cerfa.rqthPresent);
    return Boolean((cerfa[key] ?? "").trim());
  }).length;
  const challengeResponses = (application?.challenge_v2?.responses ?? []) as Array<{
    format?: string;
    text?: string;
    mediaPath?: string;
    mediaDurationSec?: number;
  }>;
  const challengeCount = challengeResponses.filter((r) =>
    isResponseComplete({
      questionId: "",
      versionId: "",
      slug: "",
      label: "",
      prompt: "",
      format: (r.format as "text" | "audio" | "video") || "text",
      text: r.text,
      mediaPath: r.mediaPath,
      mediaDurationSec: r.mediaDurationSec,
    }),
  ).length;
  const docsReceived = application
    ? DOCS.filter(
        ([kind]) =>
          listPrivateFiles(application.private_files, kind).length > 0 || Boolean(application.administrative_document_urls?.[kind]),
      ).length
    : 0;

  const checks = useMemo(() => {
    if (!application) return [];
    const items = [
      { label: "Réponses au challenge", done: challengeCount >= 3 },
      { label: "CV déposé", done: Boolean(application.cv_url) || listPrivateFiles(application.private_files, "cv").length > 0 },
      { label: "Coordonnées", done: Boolean(application.email && application.phone) },
      { label: "Inscription complète", done: filledCerfa === CERFA_FIELDS.length },
      { label: "Entreprise et tuteur", done: placed },
      { label: "Pièces justificatives", done: docsReceived === DOCS.length },
    ];
    if (feesApplicable) {
      items.push({ label: "Frais d'inscription", done: Boolean(application.registration_fee_paid_at) });
    }
    return items;
  }, [application, challengeCount, filledCerfa, placed, docsReceived, feesApplicable]);

  async function send(url: string, method: "POST" | "PATCH", body: unknown) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Enregistrement impossible");
      setPickingCompany(false);
      setShowCompanyForm(false);
      setShowTutorForm(false);
      await load(true);
      setMessage("Enregistré.");
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Enregistrement impossible");
      setBusy(false);
      return false;
    }
  }

  async function changeStatus(status: CfaApplicationStatus) {
    if (status === "admitted") {
      setForceAdmit(false);
      setConfirmAdmit(true);
      return;
    }
    if (status === "contract" && !placed) return;
    if (!window.confirm("Changer l’étape de cette candidature ?")) return;
    const response = await fetch("/api/super-admin/crm/cfa", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const result = await response.json();
    if (!response.ok) {
      setMessage(result.error || "Statut impossible");
      return;
    }
    setMessage("Statut mis à jour.");
    await load(true);
    setMessage("Statut mis à jour.");
  }

  async function changeStage(stageId: AdmissionStageId) {
    const realized = (application as { interview_realized_at?: string | null } | null)?.interview_realized_at;
    if (stageId === "decision" && !realized) {
      setMessage("Marquez d’abord l’entretien comme réalisé avant l’étape Décision.");
      return;
    }
    if (stageId === "submitted" || stageId === "interview") {
      const status = dbStatusForStage(stageId);
      await changeStatus(status);
      return;
    }
    await changeStatus(dbStatusForStage(stageId));
  }

  if (loading) {
    return <main className={`${manrope.className} min-h-screen bg-[#0A0F1E] px-6 py-10`}><div className="h-28 animate-pulse rounded-[26px] bg-[#111831]" /></main>;
  }
  if (!application) {
    return (
      <main className={`${manrope.className} min-h-screen bg-[#0A0F1E] px-6 py-10 text-[#EEF1F8]`}>
        <Link href="/super/crm/cfa">‹ CRM Apprenant</Link>
        <p className="mt-4">{message || "Dossier introuvable."}</p>
      </main>
    );
  }

  const stageCtx = {
    status: application.status,
    interviewAt: application.interview_at,
    interviewRealizedAt: (application as { interview_realized_at?: string | null }).interview_realized_at,
  };
  const currentStage = admissionStageFromApplication(stageCtx);
  const stepIndex = currentStage ? ADMISSION_STAGES.findIndex((s) => s.id === currentStage) : -1;
  const displayName = formatPersonName(`${application.first_name} ${application.last_name}`);
  const initials = `${application.first_name.charAt(0)}${application.last_name.charAt(0)}`.toUpperCase();
  const interviewRealizedAt = (application as { interview_realized_at?: string | null }).interview_realized_at;
  const interviewIsRealized = Boolean(interviewRealizedAt);

  async function markInterviewRealized() {
    await send("/api/super-admin/crm/cfa", "PATCH", {
      action: "mark_interview_realized",
      id,
    });
  }

  async function sendPositionnementLink() {
    setPositionnementSending(true);
    try {
      const res = await fetch(`/api/super/cfa/apprenants/${id}/positionnement`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Envoi du test impossible");
        return;
      }
      setMessage(json.emailed ? "Lien du test de positionnement envoyé." : "Lien créé — l’e-mail n’est pas parti.");
      setPositionnementNonce((n) => n + 1);
      await load(true);
    } finally {
      setPositionnementSending(false);
    }
  }

  const age = ageLabel(application, cerfa);
  const diploma = diplomaPill(application);
  const eligibility = computeAdmissionEligibility({
    birthDate: cerfa.birthDate || (application as { birth_date?: string | null }).birth_date,
    age: application.age,
    parcoursDiploma: String((application.parcours as { diploma?: string } | null)?.diploma ?? ""),
    hasRqth: null, // jamais révélé au jury ; serveur pourra enrichir plus tard
  });
  const existingAccount = application.origin === "existing_account" || Boolean(application.profile_id);
  const placementLabel = !company ? "Sans entreprise" : placed ? "Placé" : "Tuteur à assigner";
  const cerfaFieldTotal = CERFA_FIELDS.length;
  const fromApprentis = application.status === "admitted" || application.status === "contract";
  const backHref = fromApprentis ? "/super/crm/cfa/admis" : "/super/crm/cfa";
  const backLabel = fromApprentis ? "‹ Apprentis" : "‹ CRM Apprenant";

  return (
    <main className={`${manrope.className} min-h-screen bg-[#0A0F1E] px-4 py-6 text-[#EEF1F8] sm:px-6`}>
      <Link href={backHref} className="text-sm text-[#AEB6CC]">{backLabel}</Link>
      {message ? <p className="mt-4 rounded-2xl border border-[#26304F] bg-[#111831] px-4 py-3 text-sm">{message}</p> : null}

      <section className="mt-4 rounded-[26px] border border-[#1A2340] bg-[#111831] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-4">
            <span className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#6E5BFF] text-xl font-extrabold">{initials}</span>
            <div>
              <h1 className="text-[32px] font-extrabold leading-none">{displayName}</h1>
              <p className="mt-2 text-sm text-[#AEB6CC]">
                {getCfaSpecializationLabel(application.specialization)} · {application.email}
                {application.phone ? ` · ${application.phone}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {currentStage ? (
                  <span
                    className="rounded-full px-3 py-1 font-semibold"
                    style={{
                      background: `${ADMISSION_STAGES.find((s) => s.id === currentStage)?.color}24`,
                      color: ADMISSION_STAGES.find((s) => s.id === currentStage)?.color,
                    }}
                  >
                    {ADMISSION_STAGES.find((s) => s.id === currentStage)?.label}
                  </span>
                ) : null}
                {age ? <span className="rounded-full bg-[#1A2340] px-3 py-1 text-[#AEB6CC]">{age}</span> : null}
                {diploma ? <span className="rounded-full bg-[#1A2340] px-3 py-1 text-[#AEB6CC]">{diploma}</span> : null}
                {application.education_level ? (
                  <span className="rounded-full bg-[#1A2340] px-3 py-1 text-[#AEB6CC]">{application.education_level}</span>
                ) : null}
                <label className="inline-flex items-center gap-2 rounded-full bg-[#241C4A] px-3 py-1 font-semibold text-[#B9AFFF]">
                  <span className="text-[#8B84C9]">Provenance</span>
                  <select
                    aria-label="Provenance du prospect"
                    value={application.lead_source ?? ""}
                    onChange={(event) => {
                      const leadSource = event.target.value;
                      if (!leadSource) return;
                      void fetch("/api/super-admin/crm/cfa", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "save_lead_source", id, leadSource }),
                      }).then(async (response) => {
                        const result = await response.json();
                        if (!response.ok) {
                          setMessage(result.error || "Provenance impossible à enregistrer");
                          return;
                        }
                        setMessage(`Provenance : ${getCfaLeadSourceLabel(leadSource)}`);
                        await load(true);
                      });
                    }}
                    className="bg-transparent text-[#EEF1F8] outline-none"
                  >
                    <option value="" className="bg-[#111831] text-[#AEB6CC]">
                      Non renseignée
                    </option>
                    {CFA_LEAD_SOURCES.map((source) => (
                      <option key={source.value} value={source.value} className="bg-[#111831]">
                        {source.label}
                      </option>
                    ))}
                  </select>
                </label>
                <span
                  className={`rounded-full px-3 py-1 font-semibold ${
                    eligibility.ok ? "bg-[#0E2A1D] text-[#6BE3C0]" : "bg-[#3A2A0E] text-[#F6D68B]"
                  }`}
                >
                  {eligibility.label}
                </span>
                <span className="text-[#5D6785]">Fiche créée le {createdLabel(application.created_at)}</span>
                {application.status === "rejected" ? <span className="rounded-full border border-[#FF8A98] px-3 py-1 font-semibold text-[#FF8A98]">Non retenu</span> : null}
                <button type="button" className="text-[11px] font-semibold text-[#6C7593] hover:text-[#FF8A98]" onClick={() => setRejectOpen(true)}>Marquer non retenu</button>
                <button type="button" className="text-[11px] font-semibold text-[#6C7593] hover:text-[#FF8A98]" onClick={() => setDeleteOpen(true)}>Supprimer</button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {application.status !== "admitted" && application.status !== "contract" && application.status !== "rejected" ? (
              <button
                type="button"
                className="h-11 rounded-full bg-[#6BE39B] px-4 text-sm font-extrabold text-[#062816]"
                onClick={() => {
                  setForceAdmit(false);
                  setConfirmAdmit(true);
                }}
              >
                Passer en Admis
              </button>
            ) : null}
            <a href={`mailto:${application.email}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#26304F] px-4 text-sm font-semibold"><Mail className="h-4 w-4" />Envoyer un email</a>
            <button
              type="button"
              disabled={previewBusy || !application.profile_id}
              title={
                application.profile_id
                  ? "Ouvre l’espace apprenant en lecture — votre session Super ne change pas"
                  : "Liez d’abord un compte apprenant"
              }
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#26304F] px-4 text-sm font-semibold disabled:opacity-40"
              onClick={() => {
                if (!application.profile_id) {
                  setMessage("Liez d’abord un compte apprenant pour voir son espace.");
                  setLinkOpen(true);
                  return;
                }
                setPreviewBusy(true);
                void fetch("/api/super/learner-preview", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    userId: application.profile_id,
                    space: "apprenant",
                    returnTo: `/super/crm/cfa/apprenants/${id}`,
                  }),
                })
                  .then(async (response) => {
                    const json = await response.json().catch(() => ({}));
                    if (!response.ok) {
                      setMessage(json.error || "Ouverture impossible");
                      return;
                    }
                    window.location.href = json.href || "/dashboard/apprenant";
                  })
                  .finally(() => setPreviewBusy(false));
              }}
            >
              <Eye className="h-4 w-4" />
              {previewBusy ? "Ouverture…" : "Voir comme l’apprenant"}
            </button>
            {interviewIsRealized ? (
              <span className="inline-flex h-11 items-center rounded-full bg-[#0E2A1D] px-4 text-sm font-extrabold text-[#6BE3C0]">
                Entretien réalisé
              </span>
            ) : (
              <a href="#suivi" onClick={() => setOpenSections((current) => ({ ...current, suivi: true }))} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#26304F] px-4 text-sm font-semibold"><Calendar className="h-4 w-4" />Planifier l'entretien</a>
            )}
          </div>
        </div>
        {!interviewIsRealized ? (
          <div className="mt-4 flex flex-col gap-3 rounded-[22px] border border-[#D9459E] bg-[#2A1020] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-extrabold text-[#F29BCB]">Entretien d’admission à clôturer</p>
              <p className="mt-0.5 text-xs text-[#AEB6CC]">
                {application.interview_at
                  ? `Planifié le ${createdLabel(application.interview_at)} — cliquez pour le marquer comme réalisé.`
                  : "Aucune date n’est encore enregistrée. Vous pouvez quand même clôturer s’il a eu lieu."}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#D9459E] px-5 text-sm font-extrabold text-white disabled:opacity-40"
              onClick={() => void markInterviewRealized()}
            >
              Marquer comme réalisé
            </button>
          </div>
        ) : null}
        {positionnement && !positionnement.completed ? (
          <div className="mt-4 flex flex-col gap-3 rounded-[22px] border border-[#E7A92C] bg-[#2A220C] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-extrabold text-[#F6D68B]">Test de positionnement toujours pas fait</p>
              <p className="mt-0.5 text-xs text-[#AEB6CC]">
                {!positionnement.hasCurriculum
                  ? "Rattachez un cursus sur la fiche : le test envoyé sera celui de ce cursus."
                  : !positionnement.hasTemplate
                    ? `Cursus ${positionnement.curriculumName || "sélectionné"} — créez d’abord le test dans Super → Cursus.`
                    : positionnement.sent
                      ? `Cursus ${positionnement.curriculumName || "renseigné"} — le lien a déjà été envoyé, les réponses n’ont pas encore été reçues.`
                      : `Cursus ${positionnement.curriculumName || "renseigné sur la fiche"} — envoyez le lien du test.`}
              </p>
            </div>
            {positionnement.hasTemplate ? (
              <button
                type="button"
                disabled={positionnementSending}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#E7A92C] px-5 text-sm font-extrabold text-[#04140C] disabled:opacity-40"
                onClick={() => void sendPositionnementLink()}
              >
                {positionnementSending ? "Envoi…" : positionnement.sent ? "Renvoyer le lien" : "Envoyer le lien du test"}
              </button>
            ) : (
              <a
                href={positionnement.hasCurriculum ? "/super/crm/cfa/cursus" : "#entreprise"}
                onClick={() => {
                  if (!positionnement.hasCurriculum) setOpenSections((current) => ({ ...current, entreprise: true }));
                }}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#E7A92C] px-5 text-sm font-extrabold text-[#F6D68B]"
              >
                {positionnement.hasCurriculum ? "Créer le test du cursus" : "Renseigner le cursus"}
              </a>
            )}
          </div>
        ) : null}
        <div className="mt-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5D6785]">
            <span>Étape actuelle : <strong className="font-extrabold text-[#EEF1F8]">{ADMISSION_STAGES[stepIndex]?.label ?? "Non retenu"}</strong></span>
            <span>Cliquer sur une étape pour changer le statut</span>
          </div>
          <div role="radiogroup" aria-label="Statut de la candidature" className="flex items-center overflow-x-auto pb-1">
            {ADMISSION_STAGES.map((step, index) => {
              const active = step.id === currentStage;
              const past = stepIndex >= 0 && index < stepIndex;
              const contractReady = application.status === "admitted" && placed;
              const locked = step.id === "contract" && application.status !== "contract" && !contractReady;
              const lockTitle = application.status !== "admitted" && application.status !== "contract"
                ? "Passez d'abord au statut Admis."
                : "Rattachez d'abord une entreprise et un tuteur.";
              const barOn = stepIndex >= index;
              return (
                <div key={step.id} className="flex min-w-[92px] flex-1 items-center">
                  {index > 0 ? <span className={`mx-1 h-1 min-w-3 flex-1 rounded-full ${barOn ? "bg-[#6E5BFF]" : "bg-[#1A2340]"}`} /> : null}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={busy || locked}
                    title={locked ? lockTitle : step.label}
                    onClick={() => void changeStage(step.id)}
                    className={`h-9 shrink-0 rounded-full px-3 text-[11px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E5BFF] ${active ? "bg-[#6E5BFF] text-white" : past ? "bg-[#241C4A] text-[#B9AFFF]" : "bg-[#0B1122] text-[#5D6785]"} ${locked ? "cursor-not-allowed opacity-45" : ""}`}
                  >
                    {step.label}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <nav aria-label="Sommaire" className="sticky top-3 z-20 mt-4 flex gap-2 overflow-x-auto min-[900px]:grid min-[900px]:grid-cols-6">
        {[
          { id: "entreprise", label: "Entreprise et tuteur", state: placementLabel, color: "#6E5BFF", done: placed },
          { id: "candidature", label: "Candidature", state: `${challengeCount} / 3 réponses`, color: "#2F7CF6", done: challengeCount >= 3 },
          { id: "inscription", label: "Inscription", state: `${filledCerfa} / ${cerfaFieldTotal} champs`, color: "#14A37F", done: filledCerfa >= cerfaFieldTotal },
          { id: "documents", label: "Documents", state: `${docsReceived} / ${DOCS.length} reçus`, color: "#E7A92C", done: docsReceived === DOCS.length },
          { id: "tests", label: "Tests", state: positionnement?.completed ? "Positionnement reçu" : "Test de positionnement toujours pas fait", color: "#8B7BFF", done: Boolean(positionnement?.completed) },
          { id: "suivi", label: "Espace apprenant", state: (application as { interview_realized_at?: string | null }).interview_realized_at ? "Entretien réalisé" : application.interview_at ? "Entretien planifié" : "Échanges", color: "#D9459E", done: Boolean((application as { interview_realized_at?: string | null }).interview_realized_at || application.interview_at) },
        ].map((tile) => (
          <a key={tile.id} href={`#${tile.id}`} onClick={() => setOpenSections((current) => ({ ...current, [tile.id]: true }))} className={`min-w-[180px] rounded-[20px] border bg-[#111831] px-3 py-3 text-sm min-[900px]:min-w-0 ${visibleSection === tile.id ? "border-[#6E5BFF]" : "border-[#1A2340]"}`}>
            <span className="flex items-center gap-2 font-extrabold">
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold" style={{ background: tile.color, color: tile.color === "#E7A92C" || tile.color === "#14A37F" ? "#04140C" : "#fff" }}>{tile.done ? "✓" : ""}</span>
              {tile.label}
            </span>
            <span className="mt-1 block text-xs text-[#AEB6CC]">{tile.state}</span>
          </a>
        ))}
      </nav>

      <div className="mt-4 grid items-start gap-4 min-[1200px]:grid-cols-[minmax(0,1.4fr)_320px]">
        <div className="space-y-4">
          <section id="entreprise" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#6E5BFF] bg-[#111831] ${openSections.entreprise ? "" : "[&>*:not(header)]:hidden"}`}>
            <header className="flex items-start justify-between gap-3 border-b border-[#1A2340] px-5 py-4" style={{ background: "linear-gradient(90deg, rgba(110,91,255,.18), transparent 75%)" }}>
              <div className="flex gap-3">
                <span className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-[#6E5BFF]"><Building2 className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs font-extrabold text-[#B9AFFF]">1 · Placement</p>
                  <h2 className="text-xl font-extrabold">Entreprise et tuteur</h2>
                  <p className="text-xs text-[#AEB6CC]">Rattachez l'alternant à son entreprise d'accueil et à son maître d'apprentissage.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" aria-expanded={openSections.entreprise} onClick={() => setOpenSections((current) => ({ ...current, entreprise: !current.entreprise }))} className="rounded-full border border-[#26304F] px-3 py-1 text-xs font-semibold">{openSections.entreprise ? "Replier" : "Déplier"}</button>
                <span className="rounded-full bg-[#241C4A] px-3 py-1 text-xs font-extrabold text-[#B9AFFF]">{placementLabel}</span>
              </div>
            </header>
            <div className="grid gap-4 p-5 md:grid-cols-2">
              <div className="rounded-2xl bg-[#0B1122] p-4 md:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold">Compte apprenant</p>
                    <p className="mt-1 text-sm text-[#AEB6CC]">
                      {!application.profile_id
                        ? "Pas de compte"
                        : application.origin === "existing_account"
                          ? "Compte existant lié"
                          : "Compte créé à l'admission"}
                    </p>
                    {application.profile_id ? <p className="mt-1 text-xs text-[#5D6785]">{application.email}</p> : null}
                  </div>
                  {!application.profile_id ? (
                    <button type="button" className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-extrabold text-white" onClick={() => setLinkOpen(true)}>Lier à un compte existant</button>
                  ) : application.status !== "admitted" && application.status !== "contract" ? (
                    <button type="button" className="rounded-full border border-[#26304F] px-4 py-2 text-sm font-semibold" onClick={() => void send("/api/super-admin/crm/cfa/accounts", "POST", { action: "unlink", applicationId: id })}>Délier</button>
                  ) : null}
                </div>
                {linkOpen ? (
                  <div className="mt-4 space-y-2">
                    <input value={linkQuery} onChange={(event) => {
                      const value = event.target.value;
                      setLinkQuery(value);
                      if (value.trim().length < 2) { setLinkHits([]); return; }
                      void fetch(`/api/super-admin/crm/cfa/accounts?applicationId=${encodeURIComponent(id)}&q=${encodeURIComponent(value)}`).then(async (response) => {
                        const result = await response.json();
                        if (response.ok) setLinkHits(result.accounts ?? []);
                      });
                    }} placeholder="Nom ou e-mail" aria-label="Rechercher un compte" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#111831] px-3 text-sm" />
                    <ul className="max-h-48 overflow-auto rounded-2xl border border-[#1A2340]">
                      {linkHits.map((account) => (
                        <li key={account.id}>
                          <button type="button" disabled={account.linkedElsewhere} className="block w-full px-3 py-2 text-left text-sm disabled:opacity-40" onClick={() => {
                            const label = `${account.firstName} ${account.lastName}`.trim();
                            if (!account.sameName && !account.samePhone) setLinkPending({ id: account.id, label });
                            else void send("/api/super-admin/crm/cfa/accounts", "POST", { action: "link", applicationId: id, profileId: account.id }).then(() => setLinkOpen(false));
                          }}>
                            <span className="font-semibold">{account.firstName} {account.lastName}</span>
                            <span className="mt-0.5 block text-xs text-[#5D6785]">{[account.email, account.phone].filter(Boolean).join(" · ")}</span>
                            <span className="mt-1 flex gap-2 text-xs text-[#E7A92C]">
                              {account.sameName ? <span>Même nom</span> : null}
                              {account.samePhone ? <span>Même téléphone</span> : null}
                              {!account.sameName && !account.samePhone ? <span>Aucun point commun</span> : null}
                              {account.linkedElsewhere ? <span>Déjà lié à une candidature active</span> : null}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              <div className="rounded-2xl bg-[#0B1122] p-4 md:col-span-2">
                <p className="text-sm font-extrabold">Cursus suivi</p>
                <p className="mt-1 text-xs text-[#AEB6CC]">
                  Indique le parcours que {application.first_name} suit — utilisé pour le catalogue missions tuteur.
                </p>
                <select
                  value={String(application.cerfa_data?._staff_curriculum_id ?? "")}
                  disabled={curriculumBusy || curricula.length === 0}
                  onChange={(event) => {
                    const curriculumId = event.target.value;
                    setCurriculumBusy(true);
                    void (async () => {
                      try {
                        const response = await fetch("/api/super/cfa/admis", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id, curriculumId }),
                        });
                        const payload = await response.json().catch(() => ({}));
                        if (!response.ok) {
                          setMessage(payload.error || "Cursus non enregistré");
                          return;
                        }
                        if (curriculumId && application.email) {
                          const assigned = await fetch("/api/super/cfa/cursus", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "assign_learner",
                              email: application.email,
                              curriculumId,
                            }),
                          });
                          const assignedPayload = await assigned.json().catch(() => ({}));
                          if (!assigned.ok) {
                            setMessage(
                              assignedPayload.error ||
                                "Cursus enregistré sur le dossier. Le compte apprenant n'est pas encore relié.",
                            );
                          } else {
                            setMessage("Cursus enregistré.");
                          }
                        }
                        await load(true);
                      } finally {
                        setCurriculumBusy(false);
                      }
                    })();
                  }}
                  className="mt-3 h-11 w-full rounded-2xl border border-[#26304F] bg-[#111831] px-3 text-sm"
                >
                  <option value="">{curricula.length ? "Choisir un cursus" : "Aucun cursus disponible"}</option>
                  {curricula.map((curriculum) => (
                    <option key={curriculum.id} value={curriculum.id}>
                      {curriculum.name}
                      {curriculum.code ? ` (${curriculum.code})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-sm font-extrabold">Entreprise d'accueil</p>
                {company && !pickingCompany ? (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#0B1122] p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#241C4A] text-xs font-extrabold">{initialsOf(company.company_name)}</span>
                      <div>
                        <p className="font-extrabold">{company.company_name}</p>
                        <p className="mt-1 text-xs text-[#AEB6CC]">{[company.siret, company.city, `${company.apprenticeCount} alternant${company.apprenticeCount > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</p>
                      </div>
                    </div>
                    <button type="button" className="rounded-full border border-[#26304F] px-3 py-1.5 text-sm font-semibold" onClick={() => setPickingCompany(true)}>Changer</button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    <input value={companyQuery} onChange={(event) => setCompanyQuery(event.target.value)} placeholder="Nom, SIRET, ville" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                    {candidateCompanyName && application.alternance_status === "company_found" ? (
                      <p className="rounded-2xl border border-[#5EDCC3]/30 bg-[#5EDCC3]/10 px-3 py-2 text-xs text-[#5EDCC3]">
                        Indiquée par le candidat : {candidateCompanyName}
                      </p>
                    ) : null}
                    <ul className="max-h-48 overflow-auto rounded-2xl border border-[#1A2340]">
                      {visibleCompanies.map((item) => {
                        const indicated =
                          Boolean(candidateCompanyName) &&
                          item.company_name.toLowerCase().includes(candidateCompanyName.toLowerCase());
                        return (
                        <li key={item.id}>
                          <button type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-[#0B1122]" onClick={() => {
                            if (currentPlacement && !window.confirm("Le rattachement actuel sera clos. L'ancien tuteur n'aura plus accès à cet alternant.")) return;
                            void send("/api/super-admin/crm/cfa/placements", "POST", { action: "set_company", applicationId: id, companyId: item.id });
                          }}>
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#241C4A] text-[10px] font-extrabold">{initialsOf(item.company_name)}</span>
                            <span>
                            <span className="font-semibold">{item.company_name}</span>
                            {indicated ? <span className="ml-2 text-[11px] font-semibold text-[#5EDCC3]">Indiquée par le candidat</span> : null}
                            <span className="mt-0.5 block text-xs text-[#5D6785]">{[item.siret, item.city, `${item.apprenticeCount} alternants`].filter(Boolean).join(" · ")}</span>
                            </span>
                          </button>
                        </li>
                        );
                      })}
                    </ul>
                    <button type="button" className="text-sm font-semibold text-[#B9AFFF]" onClick={() => setShowCompanyForm((value) => !value)}>+ Créer une entreprise</button>
                    {showCompanyForm ? (
                      <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void send("/api/super-admin/crm/cfa/placements", "POST", { action: "create_company", applicationId: id, companyName: companyDraft.name, siret: companyDraft.siret, city: companyDraft.city }); }}>
                        <input required value={companyDraft.name} onChange={(event) => setCompanyDraft({ ...companyDraft, name: event.target.value })} placeholder="Nom" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                        <input value={companyDraft.siret} onChange={(event) => setCompanyDraft({ ...companyDraft, siret: event.target.value })} placeholder="SIRET" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                        <input value={companyDraft.city} onChange={(event) => setCompanyDraft({ ...companyDraft, city: event.target.value })} placeholder="Ville" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                        <button type="submit" disabled={busy} className="h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white">Créer</button>
                      </form>
                    ) : null}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-extrabold">Tuteur (maître d'apprentissage)</p>
                {!company || pickingCompany ? <p className="mt-3 rounded-2xl border border-dashed border-[#26304F] p-4 text-sm text-[#5D6785]">Choisissez d'abord l'entreprise.</p> : tutor && !pickingTutor ? (
                  <div className="mt-3 rounded-2xl bg-[#0B1122] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8782C] text-xs font-extrabold text-[#2A1305]">{initialsOf(`${tutor.first_name} ${tutor.last_name}`)}</span>
                        <div>
                          <p className="font-extrabold">{tutor.first_name} {tutor.last_name}</p>
                          <p className="text-xs text-[#AEB6CC]">{tutor.job_title || "Maître d'apprentissage"} · {tutor.apprenticeCount} alternant{tutor.apprenticeCount > 1 ? "s" : ""}</p>
                        </div>
                      </div>
                      <button type="button" className="rounded-full border border-[#26304F] px-3 py-1.5 text-sm font-semibold" onClick={() => { setPickingTutor(true); setPendingTutorId(""); }}>Changer</button>
                    </div>
                    <p className={`mt-3 text-xs font-semibold ${tutor.activated_at ? "text-[#6BE3C0]" : tutor.invited_at ? "text-[#B9AFFF]" : "text-[#5D6785]"}`}>
                      {tutor.activated_at ? "Compte actif" : tutor.invited_at ? "E-mail envoyé · en attente de première connexion" : "Pas encore assigné"}
                    </p>
                    <button type="button" disabled={busy || (tutor.last_code_sent_at ? now - new Date(tutor.last_code_sent_at).getTime() < 60_000 : false)} className="mt-2 text-sm font-semibold text-[#B9AFFF] disabled:opacity-50" onClick={() => void send("/api/super-admin/crm/cfa/placements", "POST", { action: "resend_code", applicationId: id, tutorId: tutor.id })}>
                      {tutor.last_code_sent_at && now - new Date(tutor.last_code_sent_at).getTime() < 60_000
                        ? `Renvoyer dans ${60 - Math.floor((now - new Date(tutor.last_code_sent_at).getTime()) / 1000)} s`
                        : "Renvoyer l'e-mail"}
                    </button>
                  </div>
                ) : (
                  <ul className="mt-3 max-h-48 overflow-auto rounded-2xl border border-[#1A2340]">
                    {companyTutors.map((item) => (
                      <li key={item.id}>
                        <button type="button" className={`block w-full px-3 py-2 text-left text-sm hover:bg-[#0B1122] ${pendingTutorId === item.id ? "bg-[#241C4A]" : ""}`} onClick={() => setPendingTutorId(item.id)}>
                          {item.first_name} {item.last_name}
                          <span className="mt-0.5 block text-xs text-[#5D6785]">{[item.job_title, `${item.apprenticeCount} alternants`].filter(Boolean).join(" · ")}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {company && !pickingCompany && (!tutor || pickingTutor) ? (
                  <>
                    {pendingTutorId ? (
                      <div className="mt-3 rounded-2xl bg-[#6E5BFF]/15 p-4 text-sm">
                        <p>{(companyTutors.find((item) => item.id === pendingTutorId)?.activated_at)
                          ? `${companyTutors.find((item) => item.id === pendingTutorId)?.first_name} a déjà un compte tuteur : il recevra un e-mail l'informant que ${application.first_name} ${application.last_name} lui est confié.`
                          : `${companyTutors.find((item) => item.id === pendingTutorId)?.first_name} ${companyTutors.find((item) => item.id === pendingTutorId)?.last_name} recevra un e-mail pour ouvrir son espace tuteur.`}</p>
                        {tutor ? <p className="mt-2 text-xs text-[#AEB6CC]">Le rattachement actuel sera clos.</p> : null}
                        <button type="button" disabled={busy} className="mt-3 h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white" onClick={() => void send("/api/super-admin/crm/cfa/placements", "POST", { action: "set_tutor", applicationId: id, tutorId: pendingTutorId }).then(() => setPickingTutor(false))}>Assigner et prévenir</button>
                      </div>
                    ) : null}
                    <form className="mt-3 space-y-2" onSubmit={(event) => { event.preventDefault(); void send("/api/super-admin/crm/cfa/placements", "POST", { action: "create_tutor", applicationId: id, ...tutorDraft }); }}>
                      <button type="button" className="text-sm font-semibold text-[#B9AFFF]" onClick={() => setShowTutorForm((value) => !value)}>+ Nouveau tuteur dans cette entreprise</button>
                      {showTutorForm ? (
                        <>
                          <input required aria-label="Prénom" value={tutorDraft.firstName} onChange={(event) => setTutorDraft({ ...tutorDraft, firstName: event.target.value })} placeholder="Prénom" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                          <input required aria-label="Nom" value={tutorDraft.lastName} onChange={(event) => setTutorDraft({ ...tutorDraft, lastName: event.target.value })} placeholder="Nom" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                          <input required aria-label="E-mail professionnel" type="email" value={tutorDraft.email} onChange={(event) => setTutorDraft({ ...tutorDraft, email: event.target.value })} placeholder="E-mail professionnel" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                          <input aria-label="Poste" value={tutorDraft.jobTitle} onChange={(event) => setTutorDraft({ ...tutorDraft, jobTitle: event.target.value })} placeholder="Poste" className="h-11 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 text-sm" />
                          <p className="text-xs text-[#AEB6CC]">{tutorDraft.firstName || "Le tuteur"} recevra un e-mail pour indiquer son adresse et recevoir un code.</p>
                          <button type="submit" disabled={busy} className="h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white">Assigner et prévenir</button>
                        </>
                      ) : null}
                    </form>
                  </>
                ) : null}
              </div>
            </div>
            {placements.some((item) => item.status === "ended") ? (
              <details className="border-t border-[#1A2340] px-5 py-4">
                <summary className="cursor-pointer text-sm font-extrabold">Historique des rattachements</summary>
                <ul className="mt-3 space-y-2 text-sm text-[#AEB6CC]">
                  {placements.filter((item) => item.status === "ended").map((item) => {
                    const pastCompany = companies.find((entry) => entry.id === item.company_id);
                    const pastTutor = tutors.find((entry) => entry.id === item.tutor_id);
                    return <li key={item.id}>{pastCompany?.company_name ?? "Entreprise"}{pastTutor ? ` · ${pastTutor.first_name} ${pastTutor.last_name}` : ""}{item.ended_at ? ` · clos le ${createdLabel(item.ended_at)}` : ""}</li>;
                  })}
                </ul>
              </details>
            ) : null}
          </section>

          <section id="candidature" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#2F7CF6] bg-[#111831] p-5 ${openSections.candidature ? "" : "[&>*:not(header)]:hidden"}`}>
            <SectionHead step="2 · Candidature" title="Candidature" explain="Challenge, parcours et grille d’évaluation." pill={`${challengeCount} / 3 réponses`} color="#2F7CF6" soft="#8DB8FF" icon={<ClipboardList className="h-5 w-5" />} expanded={openSections.candidature} onToggle={() => setOpenSections((current) => ({ ...current, candidature: !current.candidature }))} />
            {profileSends.length ? (
              <ul className="mt-3 space-y-1 text-sm">
                {profileSends.map((send) => (
                  <li key={send.id}>Profil envoyé à : {send.companyName} · {new Date(send.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · {send.response === "interested" ? "Intéressé" : send.response === "declined" ? "Décliné" : "Sans réponse"}</li>
                ))}
              </ul>
            ) : null}
            <div className="mt-4">
              <CfaJuryChallengePanel
                applicationId={application.id}
                specialization={application.specialization}
                challengeV2={application.challenge_v2 as {
                  responses?: Array<{
                    label?: string;
                    prompt?: string;
                    format?: string;
                    text?: string;
                    mediaPath?: string;
                    mediaSignedUrl?: string | null;
                    mediaDurationSec?: number;
                    versionId?: string;
                  }>;
                } | null}
                legacyAnswers={application.challenge_answers}
                schoolBackground={application.school_background}
                experiences={application.experiences}
                motivationText={application.motivation_text}
                parcours={application.parcours}
                alternanceStatus={application.alternance_status}
                companyNameFromParcours={candidateCompanyName}
                shareWithCompanies={(application as { share_with_companies?: boolean | null }).share_with_companies}
                shareWithCompaniesAt={(application as { share_with_companies_at?: string | null }).share_with_companies_at}
                cvUrl={application.cv_url}
                privateFiles={application.private_files}
                juryScores={application.jury_scores as {
                  curiosite?: number;
                  logique?: number;
                  communication?: number;
                  motivation?: number;
                  comment?: string;
                } | null}
                prerequisitesFlag={application.prerequisites_flag}
                onSaveScores={async (scores) => {
                  const response = await fetch("/api/super-admin/crm/cfa", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "save_jury_scores", id, scores }),
                  });
                  const result = await response.json();
                  if (!response.ok) throw new Error(result.error || "Grille impossible");
                  await load(true);
                }}
              />
            </div>
          </section>

          <section id="inscription" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#14A37F] bg-[#111831] p-5 ${openSections.inscription ? "" : "[&>*:not(header)]:hidden"}`}>
            <SectionHead step="3 · Inscription" title="Informations administratives" explain="Nécessaires au contrat d'apprentissage. Enregistrement automatique." pill={saveHint || `${filledCerfa} / ${cerfaFieldTotal} champs`} color="#14A37F" soft="#6BE3C0" icon={<ListChecks className="h-5 w-5" />} expanded={openSections.inscription} onToggle={() => setOpenSections((current) => ({ ...current, inscription: !current.inscription }))} />
            <Segments filled={filledCerfa} total={cerfaFieldTotal} color="#14A37F" />
            {([
              ["Identité", [
                ["lastName", "Nom", "text"],
                ["birthName", "Nom de naissance", "text"],
                ["firstNames", "Prénom(s)", "text"],
                ["sex", "Sexe", "sex"],
              ]],
              ["Naissance et nationalité", [
                ["birthDate", "Date de naissance", "date"],
                ["birthCity", "Commune de naissance", "text"],
                ["birthDepartment", "Département de naissance", "text"],
                ["nationality", "Nationalité", "nationality"],
              ]],
              ["Coordonnées", [
                ["email", "E-mail", "text"],
                ["phone", "Téléphone", "text"],
                ["address", "Adresse", "address"],
                ["socialSecurityNumber", "N° de sécurité sociale", "nss"],
              ]],
              ["Parcours et situation", [
                ["priorSituation", "Situation avant le contrat", "situation"],
                ["lastClass", "Dernière classe suivie", "class"],
                ["highestDiploma", "Diplôme le plus élevé", "diploma"],
                ["highLevelAthlete", "Sportif de haut niveau", "yesno"],
                ["rqth", "RQTH", "rqth"],
              ]],
            ] as const).map(([title, fields]) => (
              <div key={title} className="mt-5">
                <p className="text-sm font-extrabold text-[#6BE3C0]">{title}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {fields.map(([key, label, kind]) => (
                    <label key={key} className="text-xs text-[#AEB6CC]">
                      <span className="flex items-center gap-2">
                        {label}
                        {kind === "rqth" ? <span className="rounded-full bg-[#1A2340] px-2 py-0.5 text-[10px] font-extrabold text-[#F6D68B]">accès restreint</span> : null}
                        {cerfa[`_prefill_${key}`] === "1" ? (
                          <span className="rounded-full bg-[#1A2340] px-2 py-0.5 text-[10px] font-semibold text-[#8DB8FF]">
                            Repris de la candidature
                          </span>
                        ) : null}
                      </span>
                      {kind === "nss" && (cerfa.socialSecurityNumberMask || cerfa.socialSecurityNumber) && !showNss ? (
                        <span className="mt-1 flex h-11 items-center justify-between rounded-2xl border border-[#1E2848] bg-[#0B1122] px-3 text-sm">
                          <span>{cerfa.socialSecurityNumberMask || maskNss(cerfa.socialSecurityNumber ?? "")}</span>
                          <button type="button" className="font-semibold text-[#6BE3C0]" onClick={() => { void fetch("/api/super-admin/crm/cfa", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "audit_reveal", id, field: "socialSecurityNumber" }) }).then(async (response) => { const result = await response.json(); if (response.ok && result.value) { setCerfa((current) => ({ ...current, socialSecurityNumber: result.value })); setShowNss(true); } }); }}>Afficher</button>
                        </span>
                      ) : kind === "text" || kind === "date" || kind === "nss" ? (
                        <input aria-label={label} type={kind === "date" ? "date" : "text"} value={cerfa[key] ?? ""} placeholder={key === "birthName" ? "Si différent" : "À compléter"} onChange={(event) => setCerfa((current) => ({ ...current, [key]: event.target.value }))} className={FIELD} style={kind === "date" ? { colorScheme: "dark" } : undefined} />
                      ) : kind === "address" ? (
                        <span className="relative block">
                          <input aria-label={label} value={cerfa.address ?? ""} placeholder="À compléter" onChange={(event) => {
                            const value = event.target.value;
                            setCerfa((current) => ({ ...current, address: value }));
                            if (value.trim().length < 3) { setAddressHits([]); return; }
                            void fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(value)}&limit=5`).then((response) => response.json()).then((json) => {
                              setAddressHits(((json.features ?? []) as Array<{ properties?: { label?: string } }>).map((feature) => feature.properties?.label ?? "").filter(Boolean));
                            }).catch(() => setAddressHits([]));
                          }} className={FIELD} />
                          {addressHits.length ? (
                            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-2xl border border-[#26304F] bg-[#111831]">
                              {addressHits.map((hit) => (
                                <li key={hit}><button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#0B1122]" onClick={() => { setCerfa((current) => ({ ...current, address: hit })); setAddressHits([]); }}>{hit}</button></li>
                              ))}
                            </ul>
                          ) : null}
                        </span>
                      ) : kind === "rqth" && cerfa.rqthPresent && !showRqth ? (
                        <span className="mt-1 flex h-11 items-center justify-between rounded-2xl border border-[#1E2848] bg-[#0B1122] px-3 text-sm">
                          <span>Renseigné</span>
                          <button type="button" className="font-semibold text-[#6BE3C0]" onClick={() => { void fetch("/api/super-admin/crm/cfa", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "audit_reveal", id, field: "rqth" }) }).then(async (response) => { const result = await response.json(); if (response.ok) { setCerfa((current) => ({ ...current, rqth: String(result.value ?? "") })); setShowRqth(true); } }); }}>Afficher</button>
                        </span>
                      ) : (
                        <select aria-label={label} value={cerfa[key] ?? ""} onChange={(event) => setCerfa((current) => ({ ...current, [key]: event.target.value }))} className={FIELD}>
                          <option value="">Choisir</option>
                          {withCurrent(kind === "sex" ? SEX_OPTIONS : kind === "nationality" ? NATIONALITY_OPTIONS : kind === "situation" ? SITUATION_OPTIONS : kind === "class" ? CLASS_OPTIONS : kind === "diploma" ? DIPLOMA_OPTIONS : YES_NO, cerfa[key] ?? "").map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-5 rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
              <p className="text-sm font-extrabold text-[#6BE3C0]">Besoins spécifiques</p>
              <p className="mt-1 text-xs text-[#6C7593]">Déclaré à l’admission. Le détail n’est pas transmis au jury.</p>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-xs text-[#AEB6CC]">Aménagement demandé</dt>
                  <dd className="mt-1 font-semibold">{accommodationLabel(application.accessibility?.needsAccommodation ?? application.interview_accommodation_needed)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#AEB6CC]">RQTH (admission)</dt>
                  <dd className="mt-1 font-semibold">{rqthAdmissionLabel(application.accessibility?.rqth)}</dd>
                </div>
              </dl>
              {application.accessibility?.needsDetail ? (
                <p className="mt-3 rounded-2xl border border-[#26304F] px-3 py-2 text-sm text-[#C9D2E8]">
                  {application.accessibility.needsDetail}
                </p>
              ) : null}
            </div>
          </section>

          <section id="documents" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#E7A92C] bg-[#111831] p-5 ${openSections.documents ? "" : "[&>*:not(header)]:hidden"}`}>
            <SectionHead
              step="4 · Pièces justificatives"
              title="Documents"
              explain="Pièces à fournir avant la signature du contrat."
              pill={`${docsReceived} / ${DOCS.length} reçus`}
              color="#E7A92C"
              soft="#F6D68B"
              icon={<FolderOpen className="h-5 w-5" />}
              expanded={openSections.documents}
              onToggle={() => setOpenSections((current) => ({ ...current, documents: !current.documents }))}
              action={<label className="cursor-pointer rounded-full border border-[#26304F] px-3 py-2 text-sm font-semibold">
                + Autre
                <input type="file" accept={DOC_ACCEPT} className="hidden" onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setBusy(true);
                  void uploadStaffDocument({ applicationId: id, file, label: file.name }).then(async (error) => {
                    if (error) setMessage(error);
                    else { setMessage("Document déposé."); await load(true); }
                  }).finally(() => setBusy(false));
                }} />
              </label>}
            />
            <div className="mt-4 space-y-2">
              {DOCS.map(([kind, label, detail]) => {
                const files = listPrivateFiles(application.private_files, kind);
                const url = files[0]?.signed_url || application.administrative_document_urls?.[kind];
                const review = files[0]?.review_status;
                const note = files[0]?.review_note;
                const pill = !url && files.length === 0 ? "En attente" : review === "validated" ? "Validé" : review === "refused" ? "Refusé" : files.length > 1 ? `${files.length} reçus` : "Reçu";
                const pillClass = !url && files.length === 0 ? "bg-[#1A2340] text-[#AEB6CC]" : review === "validated" ? "bg-[#14A37F] text-[#04140C]" : review === "refused" ? "border border-[#FF8A98] text-[#FF8A98]" : "bg-[#3A2A0E] text-[#F6D68B]";
                return (
                  <div key={kind} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0B1122] px-4 py-3">
                    <div>
                      <p className="text-sm font-extrabold">{label}</p>
                      <p className="text-xs text-[#5D6785]">{detail}</p>
                      {review === "refused" && note ? <p className="mt-1 text-xs text-[#FF8A98]">{note}</p> : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`rounded-full px-2 py-1 text-[11px] font-extrabold ${pillClass}`}>{pill}</span>
                      {files.map((file, index) =>
                        file.signed_url ? (
                          <a key={`${file.path}-${index}`} className="text-sm text-[#F6D68B]" href={file.signed_url} target="_blank" rel="noreferrer">
                            Voir{files.length > 1 ? ` ${index + 1}` : ""}
                          </a>
                        ) : null,
                      )}
                      {!files.length && url ? <a className="text-sm text-[#F6D68B]" href={url} target="_blank" rel="noreferrer">Voir</a> : null}
                      {url && review !== "validated" ? <button type="button" className="text-sm font-semibold text-[#6BE3C0]" onClick={() => void send("/api/super-admin/crm/cfa", "PATCH", { action: "review_document", id, kind, review: "validated" })}>Valider</button> : null}
                      {url && review !== "refused" ? <button type="button" className="text-sm font-semibold text-[#FF8A98]" onClick={() => setRefuseKind(kind)}>Refuser</button> : null}
                      {refuseKind === kind ? (
                        <span className="flex items-center gap-2">
                          <input aria-label="Motif du refus" value={refuseNote} onChange={(event) => setRefuseNote(event.target.value)} placeholder="Motif" className="h-9 rounded-xl border border-[#26304F] bg-[#111831] px-2 text-sm" />
                          <button type="button" className="text-sm font-semibold" onClick={() => { setRefuseKind(""); void send("/api/super-admin/crm/cfa", "PATCH", { action: "review_document", id, kind, review: "refused", note: refuseNote }); }}>Confirmer</button>
                        </span>
                      ) : null}
                      <label className="cursor-pointer text-sm font-semibold">
                        Déposer
                        <input type="file" accept={DOC_ACCEPT} className="hidden" onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (!file) return;
                          setBusy(true);
                          void uploadStaffDocument({ applicationId: id, file, kind, label }).then(async (error) => {
                            if (error) setMessage(error);
                            else { setMessage(`${label} déposé.`); await load(true); }
                          }).finally(() => setBusy(false));
                        }} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="tests" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#8B7BFF] bg-[#111831] p-5 ${openSections.tests ? "" : "[&>*:not(header)]:hidden"}`}>
            <SectionHead
              step="5 · Tests"
              title="Positionnement et bilans"
              explain="Le test s’appuie sur le référentiel du cursus renseigné (15 questions min.). Prévisualisez-le comme l’apprenant avant de l’envoyer."
              pill="Cursus"
              color="#8B7BFF"
              soft="#C9C2FF"
              icon={<Brain className="h-5 w-5" />}
              expanded={openSections.tests}
              onToggle={() => setOpenSections((current) => ({ ...current, tests: !current.tests }))}
            />
            <div className="mt-4">
              <CfaFicheTestsPanel applicationId={id} refreshNonce={positionnementNonce} />
            </div>
          </section>

          <section id="suivi" className={`scroll-mt-28 overflow-hidden rounded-[26px] border border-[#1A2340] border-t-4 border-t-[#D9459E] bg-[#111831] p-5 ${openSections.suivi ? "" : "[&>*:not(header)]:hidden"}`}>
            <SectionHead
              step="6 · Espace apprenant"
              title="Espace apprenant"
              explain="Échanges, PDF, et trame d’entretien à remplir question par question."
              pill={(application as { interview_realized_at?: string | null }).interview_realized_at ? "Entretien réalisé" : application.interview_at ? "Entretien planifié" : "À suivre"}
              color="#D9459E"
              soft="#F29BCB"
              icon={<NotebookPen className="h-5 w-5" />}
              expanded={openSections.suivi}
              onToggle={() => setOpenSections((current) => ({ ...current, suivi: !current.suivi }))}
            />
            {(application.interview_accommodation_needed || application.accessibility?.needsAccommodation) ? (
              <p className="mt-3 rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-xs text-[#AEB6CC]">
                Aménagement prévu pour l’entretien : voir avec la référente handicap
              </p>
            ) : null}
            <div className="mt-4 rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
              <p className="text-sm font-extrabold">Entretien d’admission</p>
              <p className="mt-1 text-xs text-[#AEB6CC]">La date et le message partent au candidat.</p>
              {application.interview_at && !editingInterview ? (
                <div className="mt-3">
                  <p className="text-sm">{createdLabel(application.interview_at)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="h-10 rounded-full border border-[#26304F] px-4 text-sm font-semibold" onClick={() => setEditingInterview(true)}>Modifier</button>
                    {!interviewIsRealized ? (
                      <button
                        type="button"
                        disabled={busy}
                        className="h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white"
                        onClick={() => void markInterviewRealized()}
                      >
                        Marquer comme réalisé
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <>
                  <label className="mt-3 block text-xs text-[#AEB6CC]">Date et heure
                    <input aria-label="Date et heure de l'entretien" type="datetime-local" value={interviewAt} onChange={(event) => setInterviewAt(event.target.value)} className="mt-1 h-11 w-full rounded-2xl border border-[#26304F] bg-[#111831] px-3 text-sm text-[#EEF1F8]" style={{ colorScheme: "dark" }} />
                  </label>
                  <label className="mt-3 block text-xs text-[#AEB6CC]">Message au candidat
                    <textarea aria-label="Message au candidat" value={interviewNotes} onChange={(event) => setInterviewNotes(event.target.value)} rows={4} className="mt-1 w-full rounded-2xl border border-[#26304F] bg-[#111831] p-3 text-sm text-[#EEF1F8]" />
                  </label>
                  <button type="button" disabled={busy} className="mt-3 h-11 w-full rounded-full bg-[#6E5BFF] text-sm font-extrabold text-white" onClick={() => {
                    if (!interviewAt) { setMessage("Choisis une date et une heure."); return; }
                    void fetch("/api/super-admin/crm/cfa", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: "interview", interviewAt: new Date(interviewAt).toISOString(), interviewNotes }) }).then(async (response) => {
                      const result = await response.json();
                      if (!response.ok) setMessage(result.error || "Entretien impossible");
                      else { setEditingInterview(false); setMessage(result.emailSent ? "Invitation envoyée." : "Entretien enregistré."); await load(true); }
                    });
                  }}>Envoyer l&apos;invitation</button>
                </>
              )}
            </div>
            <div className="mt-4">
              <CfaInterviewGuideForm
                applicationId={id}
                juryScores={application.jury_scores as Record<string, unknown> | null}
                onSaved={() => load(true)}
              />
            </div>
            <div className="mt-4">
              <CfaPersonRegister
                personId={id}
                allowLog
                followUpOnly
                title="Échanges avec l’apprenant"
                subtitle="Appels, entretiens, visios, notes et PDF : cliquez une carte pour tout lire."
              />
            </div>
          </section>
        </div>

        <aside className="space-y-4 min-[1200px]:sticky min-[1200px]:top-4">
          <CfaPersonRegister key={`${id}-${application?.updated_at ?? ""}`} personId={id} collapsible />
          <section className="rounded-[26px] border border-[#1A2340] bg-[#111831] p-5">
            <p className="text-sm text-[#AEB6CC]">Dossier complet</p>
            <p className="text-3xl font-extrabold">{checks.filter((item) => item.done).length}<span className="text-base text-[#5D6785]"> / {checks.length}</span></p>
            <Segments filled={checks.filter((item) => item.done).length} total={checks.length} color="#6E5BFF" />
            <ul className="mt-3 space-y-2 text-sm">
              {checks.map((item) => (
                <li key={item.label} className={item.done ? "text-[#6BE3C0]" : "text-[#5D6785]"}>{item.done ? "✓" : "○"} {item.label}</li>
              ))}
            </ul>
          </section>
          {feesApplicable ? (
          <section className={`rounded-[26px] p-5 ${application.registration_fee_paid_at ? "bg-[#0E2A1D] text-[#6BE3C0]" : "bg-[#3A2A0E] text-[#F6D68B]"}`}>
            <p className="text-sm font-extrabold">Frais d'inscription</p>
            <p className="mt-1 text-xs">{application.registration_fee_paid_at ? `Payé le ${createdLabel(application.registration_fee_paid_at)} · ${{ cheque: "Chèque", transfer: "Virement", card: "CB", cash: "Espèces", covered: "Prise en charge (OPCO / employeur)" }[application.cerfa_data?._fee_method ?? ""] ?? "Moyen non précisé"}` : "En attente"}</p>
            {application.registration_fee_paid_at ? null : (
              <div className="mt-3 flex flex-wrap gap-2">
                <select aria-label="Moyen de paiement" value={feeMethod} onChange={(event) => setFeeMethod(event.target.value)} className="h-10 rounded-full border border-[#E7A92C] bg-transparent px-3 text-sm text-[#F6D68B]">
                  <option value="cheque">Chèque</option>
                  <option value="transfer">Virement</option>
                  <option value="card">CB</option>
                  <option value="cash">Espèces</option>
                  <option value="covered">Prise en charge (OPCO / employeur)</option>
                </select>
                <button type="button" disabled={busy} className="h-10 rounded-full bg-[#E7A92C] px-4 text-sm font-extrabold text-[#2A1F06]" onClick={() => void send("/api/super-admin/crm/cfa", "PATCH", { action: "mark_fee", id, method: feeMethod })}>Marquer payé</button>
              </div>
            )}
          </section>
          ) : (
            <section className="rounded-[26px] border border-[#1A2340] bg-[#111831] p-5 text-[#AEB6CC]">
              <p className="text-sm font-extrabold text-[#EEF1F8]">Frais d&apos;inscription</p>
              <p className="mt-1 text-xs">Non applicables pour l’apprentissage (désactivés par défaut — en attente de votre validation métier).</p>
            </section>
          )}
        </aside>
      </div>

      {confirmAdmit ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#111831] p-6">
            <h2 className="text-xl font-extrabold">Passer en Admis</h2>
            <p className="mt-3 text-sm text-[#AEB6CC]">
              {existingAccount
                ? "Le rôle apprenant sera ajouté au compte existant. Un e-mail d'information part, sans nouveau code."
                : "Un compte apprenant sera créé s’il n’existe pas. Un code OTP part par e-mail, puis le candidat définit son mot de passe."}
            </p>
            {!application.administrative_documents_submitted_at ? (
              <label className="mt-4 flex items-start gap-3 rounded-2xl border border-[#E7A92C]/40 bg-[#3A2A0E] p-4 text-sm text-[#F6D68B]">
                <input
                  type="checkbox"
                  checked={forceAdmit}
                  onChange={(event) => setForceAdmit(event.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span>
                  Dossier administratif incomplet : j’admets quand même (création du compte maintenant, justificatifs à compléter ensuite).
                </span>
              </label>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="h-10 rounded-full px-4 text-sm"
                onClick={() => {
                  setConfirmAdmit(false);
                  setForceAdmit(false);
                }}
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={admitBusy || (!application.administrative_documents_submitted_at && !forceAdmit)}
                className="h-10 rounded-full bg-[#6BE39B] px-4 text-sm font-extrabold text-[#062816] disabled:opacity-40"
                onClick={() => {
                  setAdmitBusy(true);
                  void fetch("/api/super-admin/crm/cfa", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      id,
                      status: "admitted",
                      forceAdmit: !application.administrative_documents_submitted_at && forceAdmit,
                    }),
                  })
                    .then(async (response) => {
                      const result = await response.json();
                      if (!response.ok) {
                        if (result.needsForceAdmit) {
                          setForceAdmit(false);
                          setMessage(result.error || "Cochez l’admission forcée pour continuer.");
                          return;
                        }
                        setMessage(result.error || "Admission impossible");
                        return;
                      }
                      setConfirmAdmit(false);
                      setForceAdmit(false);
                      setMessage(
                        existingAccount
                          ? "Admis · compte existant informé."
                          : "Admis · compte créé, OTP envoyé.",
                      );
                      await load(true);
                    })
                    .finally(() => setAdmitBusy(false));
                }}
              >
                {admitBusy ? "Admission…" : "Confirmer l’admission"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {linkPending ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#111831] p-6">
            <h2 className="text-xl font-extrabold">Aucun point commun</h2>
            <p className="mt-3 text-sm text-[#E7A92C]">{linkPending.label} n'a ni le même nom ni le même téléphone que cette candidature.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="h-10 rounded-full px-4 text-sm" onClick={() => setLinkPending(null)}>Annuler</button>
              <button type="button" className="h-10 rounded-full bg-[#E7A92C] px-4 text-sm font-extrabold text-[#2A1F06]" onClick={() => { const pending = linkPending; setLinkPending(null); void send("/api/super-admin/crm/cfa/accounts", "POST", { action: "link", applicationId: id, profileId: pending.id, confirmNoMatch: true }).then(() => setLinkOpen(false)); }}>Confirmer le lien</button>
            </div>
          </div>
        </div>
      ) : null}
      {rejectOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form className="w-full max-w-md rounded-[26px] bg-[#111831] p-6" onSubmit={(event) => { event.preventDefault(); setRejectOpen(false); void fetch("/api/super-admin/crm/cfa", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: "rejected", decisionNotes: rejectNote }) }).then(async (response) => { const result = await response.json(); if (!response.ok) setMessage(result.error || "Statut impossible"); else { setMessage("Candidature marquée non retenue."); await load(true); } }); }}>
            <h2 className="text-xl font-extrabold">Marquer non retenu</h2>
            <label className="mt-3 block text-sm text-[#AEB6CC]">Motif, facultatif
              <textarea aria-label="Motif" value={rejectNote} onChange={(event) => setRejectNote(event.target.value)} rows={3} className="mt-1 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] p-3 text-sm text-[#EEF1F8]" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="h-10 rounded-full px-4 text-sm" onClick={() => setRejectOpen(false)}>Annuler</button>
              <button type="submit" className="h-10 rounded-full border border-[#FF8A98] px-4 text-sm font-extrabold text-[#FF8A98]">Confirmer</button>
            </div>
          </form>
        </div>
      ) : null}
      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-[26px] bg-[#111831] p-6">
            <h2 className="text-xl font-extrabold">Supprimer le dossier</h2>
            <p className="mt-2 text-sm text-[#AEB6CC]">
              {displayName} sera retiré des admissions. Cette action est définitive.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="h-10 rounded-full px-4 text-sm" disabled={deleting} onClick={() => setDeleteOpen(false)}>Annuler</button>
              <button
                type="button"
                disabled={deleting}
                className="h-10 rounded-full bg-[#FF5D73] px-4 text-sm font-extrabold text-white disabled:opacity-50"
                onClick={() => {
                  setDeleting(true);
                  void fetch(`/api/super-admin/crm/cfa?id=${encodeURIComponent(id)}`, { method: "DELETE" }).then(async (response) => {
                    const result = await response.json().catch(() => ({}));
                    setDeleting(false);
                    if (!response.ok) {
                      setDeleteOpen(false);
                      setMessage(result.error || "Suppression impossible");
                      return;
                    }
                    router.push("/super/crm/cfa");
                  });
                }}
              >
                {deleting ? "Suppression…" : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
