"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ClipboardList,
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { TrainingCourseRow, TrainingCourseFaqItem } from "@/lib/training-courses/types";
import {
  normalizePageBlocks,
  normalizeProgramStructure,
  type TrainingInstructor,
  type TrainingPageBlock,
  type TrainingProgramSection,
  type TrainingSessionRow,
} from "@/lib/training-courses/cms-types";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";
import { TrainingProgramBuilder } from "@/components/super-admin/training-cms/training-program-builder";
import { TrainingInstructorsPicker } from "@/components/super-admin/training-cms/training-instructors-picker";
import { PositionnementQuestionsEditor } from "@/components/super-admin/training-cms/positionnement-questions-editor";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import { TrainingOpenBadgePicker } from "@/components/super-admin/training-cms/training-open-badge-picker";
import { TrainingPageBlocksEditor } from "@/components/super-admin/training-cms/training-page-blocks-editor";
import { TrainingLinesEditor } from "@/components/super-admin/training-cms/training-lines-editor";
import { TrainingMediaUploader } from "@/components/super-admin/training-cms/training-media-uploader";
import { TrainingFaqEditor } from "@/components/super-admin/training-cms/training-faq-editor";
import { TrainingSessionsEditor } from "@/components/super-admin/training-cms/training-sessions-editor";
import {
  TrainingAiGenerateModal,
  type TrainingAiGeneratedContent,
} from "@/components/super-admin/training-cms/training-ai-generate-modal";
import { edgeMarketingHref } from "@/lib/edge-site/edge-marketing-path";
import { isCareCatalogCourse } from "@/lib/training-courses/care-catalog";
import {
  assessQualiopiFicheCompliance,
  QUALIOPI_FICHE_STATUS_DOT,
  QUALIOPI_FINANCING_OPTIONS,
  QUALIOPI_MODALITY_DETAIL_OPTIONS,
  modalityDetailOptionId,
  QUALIOPI_PEDAGOGICAL_MODALITIES,
  QUALIOPI_RECOGNITION_TYPES,
  qualiopiFicheStatusTone,
} from "@/lib/training-courses/qualiopi-fiche";

type CmsState = {
  slug: string;
  title: string;
  short_description: string;
  long_description: string;
  domain: string;
  cover_url: string;
  duration: string;
  level: string;
  formats: string[];
  objectives: string[];
  skills: string[];
  prerequisites: string;
  audience: string[];
  benefits: string[];
  case_studies: string[];
  deliverables: string[];
  methodology: string[];
  why_choose: string[];
  intra_price: string;
  inter_price: string;
  max_intra_participants: string;
  badge_name: string;
  badge_class_id: string | null;
  meta_description: string;
  seo_tags: string[];
  faq: TrainingCourseFaqItem[];
  instructors: TrainingInstructor[];
  program_structure: TrainingProgramSection[];
  page_blocks: TrainingPageBlock[];
  sessions: TrainingSessionRow[];
  illustrations: string[];
  is_active: boolean;
  recognition_type: string;
  recognition_detail: string;
  pedagogical_modality: string;
  pedagogical_modality_detail: string;
  financing_modalities: string;
  price_on_quote: boolean;
  results_method_override: string;
};

const TABS = [
  { id: "general", label: "Général" },
  { id: "content", label: "Contenu" },
  { id: "program", label: "Programme" },
  { id: "trainers", label: "Intervenants" },
  { id: "page", label: "Page" },
  { id: "pricing", label: "Tarifs & sessions" },
  { id: "seo", label: "SEO" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const INPUT =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#635BFF]/40 focus:ring-2 focus:ring-[#635BFF]/10";
const TEXTAREA = `${INPUT} min-h-[88px] resize-y`;
/** Styles forcés clairs — le chrome Control sombre ne doit pas écraser ce bloc. */
const QUALIOPI_INPUT =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#635BFF]/40 focus:ring-2 focus:ring-[#635BFF]/10 [color-scheme:light]";
const QUALIOPI_TEXTAREA = `${QUALIOPI_INPUT} min-h-[72px] resize-y`;

function courseToState(course: TrainingCourseRow): CmsState {
  return {
    slug: course.slug,
    title: course.title,
    short_description: course.short_description ?? "",
    long_description: course.long_description ?? "",
    domain: course.domain ?? "",
    cover_url: course.cover_url ?? "",
    duration: course.duration ?? "",
    level: course.level ?? "",
    formats: course.formats ?? [],
    objectives: course.objectives ?? [],
    skills: course.skills ?? [],
    prerequisites: course.prerequisites ?? "",
    audience: course.audience ?? [],
    benefits: course.benefits ?? [],
    case_studies: course.case_studies ?? [],
    deliverables: course.deliverables ?? [],
    methodology: course.methodology ?? [],
    why_choose: course.why_choose ?? [],
    intra_price: course.intra_price != null ? String(course.intra_price) : "",
    inter_price: course.inter_price != null ? String(course.inter_price) : "",
    max_intra_participants: String(course.max_intra_participants ?? 12),
    badge_name: course.badge_name ?? "",
    badge_class_id: course.badge_class_id ?? null,
    meta_description: course.meta_description ?? "",
    seo_tags: course.seo_tags ?? [],
    faq: course.faq ?? [],
    instructors: (course.instructors as TrainingInstructor[] | null) ?? [],
    program_structure: normalizeProgramStructure(course.program_structure, course.program),
    page_blocks: normalizePageBlocks(course.page_blocks),
    sessions: (course.sessions as TrainingSessionRow[] | null) ?? [],
    illustrations: course.illustrations ?? [],
    is_active: course.is_active ?? true,
    recognition_type: course.recognition_type ?? "",
    recognition_detail: course.recognition_detail ?? "",
    pedagogical_modality: course.pedagogical_modality ?? "",
    pedagogical_modality_detail: course.pedagogical_modality_detail ?? "",
    financing_modalities: course.financing_modalities ?? "",
    price_on_quote: Boolean(course.price_on_quote),
    results_method_override: course.results_method_override ?? "",
  };
}

function stateToPayload(state: CmsState) {
  const primary = state.instructors.find((i) => i.role === "primary");
  return {
    slug: state.slug.trim(),
    title: state.title.trim(),
    short_description: state.short_description.trim() || null,
    long_description: state.long_description.trim() || null,
    domain: state.domain.trim() || null,
    cover_url: state.cover_url.trim() || null,
    duration: state.duration.trim() || null,
    level: state.level.trim() || null,
    formats: state.formats.length ? state.formats : null,
    objectives: state.objectives.filter(Boolean).length ? state.objectives.filter(Boolean) : null,
    skills: state.skills.filter(Boolean).length ? state.skills.filter(Boolean) : null,
    prerequisites: state.prerequisites.trim() || null,
    audience: state.audience.filter(Boolean).length ? state.audience.filter(Boolean) : null,
    benefits: state.benefits.filter(Boolean).length ? state.benefits.filter(Boolean) : null,
    case_studies: state.case_studies.filter(Boolean).length ? state.case_studies.filter(Boolean) : null,
    deliverables: state.deliverables.filter(Boolean).length ? state.deliverables.filter(Boolean) : null,
    methodology: state.methodology.filter(Boolean).length ? state.methodology.filter(Boolean) : null,
    why_choose: state.why_choose.filter(Boolean).length ? state.why_choose.filter(Boolean) : null,
    intra_price: state.intra_price.trim() ? Number(state.intra_price) : null,
    inter_price: state.inter_price.trim() ? Number(state.inter_price) : null,
    max_intra_participants: Number(state.max_intra_participants) || 12,
    badge_name: state.badge_name.trim() || null,
    badge_class_id: state.badge_class_id,
    meta_description: state.meta_description.trim() || null,
    seo_tags: state.seo_tags.filter(Boolean).length ? state.seo_tags.filter(Boolean) : null,
    faq: state.faq.filter((f) => f.q.trim() && f.a.trim()).length
      ? state.faq.filter((f) => f.q.trim() && f.a.trim())
      : null,
    instructors: state.instructors,
    program_structure: state.program_structure,
    program: null,
    page_blocks: state.page_blocks,
    sessions: state.sessions,
    illustrations: state.illustrations.filter(Boolean).length ? state.illustrations.filter(Boolean) : null,
    trainer_id: primary?.expert_id ?? null,
    trainer_name: primary ? `${primary.first_name} ${primary.last_name}`.trim() : null,
    trainer_headline: primary?.headline ?? null,
    trainer_photo_url: primary?.photo_url ?? null,
    is_active: state.is_active,
    recognition_type: state.recognition_type.trim() || null,
    recognition_detail: state.recognition_detail.trim() || null,
    pedagogical_modality: state.pedagogical_modality.trim() || null,
    pedagogical_modality_detail: state.pedagogical_modality_detail.trim() || null,
    financing_modalities: state.financing_modalities.trim() || null,
    price_on_quote: state.price_on_quote,
    results_method_override: state.results_method_override.trim() || null,
  };
}

type Catalog = "business" | "online" | "care" | "modules";

export function TrainingCoursesCms({ catalog = "business" }: { catalog?: Catalog }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const online = catalog === "online";
  const care = catalog === "care";
  const modules = catalog === "modules";
  const sourceQuery = modules ? "?source=module" : "";
  const [courses, setCourses] = useState<TrainingCourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);
  const [lmsConverting, setLmsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [tab, setTab] = useState<TabId>("general");
  const [state, setState] = useState<CmsState | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [positionnementBusy, setPositionnementBusy] = useState(false);
  const [hasCoursePositionnement, setHasCoursePositionnement] = useState(false);
  const [positionnementTitle, setPositionnementTitle] = useState<string | null>(null);
  const [positionnementQuestions, setPositionnementQuestions] = useState<AssessmentQuestion[]>(
    [],
  );
  const [editingPositionnement, setEditingPositionnement] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/training-courses${sourceQuery}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur de chargement");
      setCourses(json.courses ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [sourceQuery]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  // Deep-link Preuves catalogue : ?edit=<id>&field=<id>
  useEffect(() => {
    const editId = searchParams.get("edit");
    if (!editId || !courses.length) return;
    if (courses.some((c) => c.id === editId)) {
      setSelectedId(editId);
      setTab("general");
      const field = searchParams.get("field");
      if (field) {
        window.setTimeout(() => {
          document.getElementById(`qualiopi-field-${field}`)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 250);
      }
    }
  }, [searchParams, courses]);

  const catalogCourses = useMemo(() => {
    if (care) return courses.filter(isCareCatalogCourse);
    return courses;
  }, [courses, care]);

  const domains = useMemo(() => {
    const set = new Set(catalogCourses.map((c) => c.domain).filter(Boolean) as string[]);
    return ["all", ...Array.from(set).sort()];
  }, [catalogCourses]);

  const filtered = useMemo(() => {
    return catalogCourses.filter((c) => {
      if (domainFilter !== "all" && c.domain !== domainFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.domain ?? "").toLowerCase().includes(q)
      );
    });
  }, [catalogCourses, domainFilter, search]);

  const selected = courses.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (selected) setState(courseToState(selected));
    else setState(null);
  }, [selected]);

  const loadPositionnement = useCallback(async (courseId: string) => {
    try {
      const res = await fetch(`/api/super/training-courses/${courseId}/positionnement`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Positionnement");
      setHasCoursePositionnement(Boolean(json.has_course_template));
      setPositionnementTitle(
        json.has_course_template ? String(json.template?.title || "Test de positionnement") : null,
      );
      setPositionnementQuestions(
        Array.isArray(json.template?.questions)
          ? (json.template.questions as AssessmentQuestion[])
          : [],
      );
    } catch {
      setHasCoursePositionnement(false);
      setPositionnementTitle(null);
      setPositionnementQuestions([]);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      setEditingPositionnement(false);
      void loadPositionnement(selectedId);
    } else {
      setHasCoursePositionnement(false);
      setPositionnementTitle(null);
      setPositionnementQuestions([]);
      setEditingPositionnement(false);
    }
  }, [selectedId, loadPositionnement]);

  const handleExportCatalog = async () => {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/training-courses/export${sourceQuery}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Export impossible");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = modules
        ? `modules-byound-${new Date().toISOString().slice(0, 10)}.xlsx`
        : `catalogue-formations-byound-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(
        modules
          ? `Modules exportés · ${courses.length} module(s).`
          : `Catalogue exporté · ${courses.length} formation(s).`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export impossible");
    } finally {
      setExporting(false);
    }
  };

  const handleCreatePositionnement = async () => {
    if (!selected) return;
    setPositionnementBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/training-courses/${selected.id}/positionnement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Création impossible");
      setHasCoursePositionnement(true);
      setPositionnementTitle(String(json.template?.title || "Test de positionnement"));
      setPositionnementQuestions(
        Array.isArray(json.template?.questions)
          ? (json.template.questions as AssessmentQuestion[])
          : [],
      );
      setMessage(
        json.created
          ? "Test de positionnement créé à partir des objectifs de la formation."
          : "Test de positionnement déjà en place — mis à jour.",
      );
      setTab("content");
      setEditingPositionnement(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Création positionnement impossible");
    } finally {
      setPositionnementBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    const ok = window.confirm(
      `Supprimer définitivement « ${selected.title} » du catalogue ? Cette action est irréversible.`,
    );
    if (!ok) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/super/training-courses/${selected.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Suppression impossible");
      setCourses((prev) => prev.filter((c) => c.id !== selected.id));
      setSelectedId(null);
      setState(null);
      setMessage("Formation supprimée du catalogue.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Suppression impossible");
    } finally {
      setDeleting(false);
    }
  };

  const patch = <K extends keyof CmsState>(key: K, value: CmsState[K]) => {
    setState((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSave = async () => {
    if (!selected || !state) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/super/training-courses/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stateToPayload(state)),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur de sauvegarde");
      setCourses((prev) => prev.map((c) => (c.id === selected.id ? json.course : c)));
      setState(courseToState(json.course));
      setMessage(modules ? "Module enregistré." : "Formation enregistrée.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    const title = window.prompt(
      modules ? "Titre du nouveau module" : "Titre de la nouvelle formation",
      modules ? "Nouveau module" : "Nouvelle formation",
    );
    if (!title?.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/super/training-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create-blank",
          title: title.trim(),
          ...(modules ? { source: "module" } : {}),
          ...(care ? { catalog_surfaces: ["care"] } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur");
      setCourses((prev) => [...prev, json.course]);
      setSelectedId(json.course.id);
      setMessage(
        modules
          ? "Module créé. Complétez la fiche (objectifs, prérequis, programme)."
          : "Formation créée. Pensez à créer un test de positionnement (bouton dans Contenu).",
      );
      setTab("content");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setCreating(false);
    }
  };

  const handleImportFile = async (file: File) => {
    setImporting(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/super/training-courses/import${sourceQuery}`, {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import impossible");
      const created = json.created ?? 0;
      const updated = json.updated ?? 0;
      const errCount = Array.isArray(json.errors) ? json.errors.length : 0;
      const parts = [
        created ? `${created} créée${created > 1 ? "s" : ""}` : null,
        updated ? `${updated} mise${updated > 1 ? "s" : ""} à jour` : null,
      ].filter(Boolean);
      setMessage(
        parts.length
          ? `Import OK — ${parts.join(", ")}${errCount ? ` (${errCount} erreur${errCount > 1 ? "s" : ""})` : ""}.`
          : errCount
            ? `Import échoué — ${errCount} erreur${errCount > 1 ? "s" : ""}.`
            : modules
              ? "Aucun module importé."
              : "Aucune formation importée.",
      );
      if (errCount && json.errors?.[0]?.error) {
        setError(json.errors.map((e: { error: string }) => e.error).slice(0, 3).join(" · "));
      }
      await loadCourses();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import impossible");
    } finally {
      setImporting(false);
      if (importFileRef.current) importFileRef.current.value = "";
    }
  };

  const applyAi = (content: TrainingAiGeneratedContent | Record<string, unknown>) => {
    if (!state) return;
    const rawProgram = content.program_structure ?? (content as { program?: unknown }).program;
    const normalized = normalizeAiProgramStructure(rawProgram);
    const programStructure = normalized.length ? normalized : state.program_structure;

    setState({
      ...state,
      slug: content.slug ? String(content.slug) : state.slug,
      title: String(content.title ?? state.title),
      domain: content.domain ? String(content.domain) : state.domain,
      short_description: String(content.short_description ?? state.short_description),
      long_description: String(content.long_description ?? state.long_description),
      duration: String(content.duration ?? state.duration),
      level: String(content.level ?? state.level),
      objectives: Array.isArray(content.objectives) ? (content.objectives as string[]) : state.objectives,
      skills: Array.isArray(content.skills) ? (content.skills as string[]) : state.skills,
      benefits: Array.isArray(content.benefits) ? (content.benefits as string[]) : state.benefits,
      why_choose: Array.isArray(content.why_choose) ? (content.why_choose as string[]) : state.why_choose,
      case_studies: Array.isArray(content.case_studies) ? (content.case_studies as string[]) : state.case_studies,
      deliverables: Array.isArray(content.deliverables) ? (content.deliverables as string[]) : state.deliverables,
      methodology: Array.isArray(content.methodology) ? (content.methodology as string[]) : state.methodology,
      prerequisites: String(content.prerequisites ?? state.prerequisites),
      audience: Array.isArray(content.audience) ? (content.audience as string[]) : state.audience,
      badge_name: String(content.badge_name ?? state.badge_name),
      inter_price: content.inter_price != null ? String(content.inter_price) : state.inter_price,
      intra_price: content.intra_price != null ? String(content.intra_price) : state.intra_price,
      max_intra_participants:
        content.max_intra_participants != null
          ? String(content.max_intra_participants)
          : state.max_intra_participants,
      formats: Array.isArray(content.formats) ? (content.formats as string[]) : state.formats,
      meta_description: String(content.meta_description ?? state.meta_description),
      seo_tags: Array.isArray(content.seo_tags) ? (content.seo_tags as string[]) : state.seo_tags,
      faq: Array.isArray(content.faq) ? (content.faq as TrainingCourseFaqItem[]) : state.faq,
      program_structure: programStructure,
    });
  };

  const handleAiGenerated = (content: TrainingAiGeneratedContent) => {
    applyAi(content);
    setMessage(
      "Fiche générée avec programme Section → Chapitre → Sous-chapitre. Vérifiez l'onglet Programme puis Enregistrer.",
    );
    setTab("program");
  };

  const runAiImprove = async () => {
    if (!state) return;
    if (!state.title.trim()) {
      setError("Saisissez au minimum un titre.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/super/formations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "improve",
          title: state.title,
          domain: state.domain,
          duration: state.duration,
          level: state.level,
          existing: stateToPayload(state),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur IA");
      applyAi(json.content);
      setMessage(
        "Fiche améliorée avec programme Section → Chapitre → Sous-chapitre. Vérifiez l'onglet Programme puis Enregistrer.",
      );
      setTab("program");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur IA");
    } finally {
      setGenerating(false);
    }
  };

  const runAiProgram = async () => {
    if (!state) return;
    if (!state.title.trim()) {
      setError("Saisissez au minimum un titre avant de générer le programme.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/super/formations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "program",
          title: state.title,
          domain: state.domain,
          duration: state.duration,
          level: state.level,
          audience: state.audience,
          existing: stateToPayload(state),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur IA");
      const programStructure = normalizeAiProgramStructure(json.content?.program_structure);
      if (!programStructure.length) {
        throw new Error("Programme IA vide — relancez la génération.");
      }
      patch("program_structure", programStructure);
      const chapters = programStructure.reduce((n, s) => n + s.chapters.length, 0);
      const subs = programStructure.reduce(
        (n, s) => n + s.chapters.reduce((m, c) => m + c.subchapters.length, 0),
        0,
      );
      setMessage(
        `Programme Byound AI : ${programStructure.length} sections · ${chapters} chapitres · ${subs} sous-chapitres. Vérifiez puis Enregistrer.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur IA");
    } finally {
      setGenerating(false);
    }
  };

  const convertToLmsCourse = async (force = false) => {
    if (!selected) return;
    if (!state?.program_structure?.length) {
      setError("Programme vide — ajoutez des sections avant de créer la formation LMS.");
      return;
    }
    setLmsConverting(true);
    setError(null);
    setMessage(null);
    try {
      // Persister le programme courant pour que l'API lise la dernière structure
      const saveRes = await fetch(`/api/super/training-courses/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stateToPayload(state)),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveJson.error ?? "Enregistrement impossible avant conversion");
      setCourses((prev) => prev.map((c) => (c.id === selected.id ? { ...c, ...saveJson.course } : c)));

      const url = `/api/super/training-courses/${selected.id}/create-lms-course${force ? "?force=1" : ""}`;
      const res = await fetch(url, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Conversion LMS impossible");

      if (json.courseId) {
        setCourses((prev) =>
          prev.map((c) => (c.id === selected.id ? { ...c, lms_course_id: json.courseId } : c)),
        );
      }

      setMessage(
        json.alreadyLinked
          ? "Formation LMS déjà liée — ouverture du builder."
          : "Brouillon LMS créé à partir du programme catalogue.",
      );
      if (json.studioUrl) {
        router.push(json.studioUrl);
      } else if (json.courseId) {
        router.push(`/super/studio/formations/${json.courseId}/structure`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur conversion LMS");
    } finally {
      setLmsConverting(false);
    }
  };

  return (
    <>
    <TrainingAiGenerateModal
      open={aiModalOpen}
      onOpenChange={setAiModalOpen}
      onGenerated={handleAiGenerated}
      defaults={
        state
          ? {
              domain: state.domain,
              duration: state.duration,
              level: state.level,
              audience: state.audience.join(", "),
              formats: state.formats.join(", "),
              inter_price: state.inter_price,
              intra_price: state.intra_price,
            }
          : undefined
      }
    />
    <div className="mx-auto max-w-[1500px] space-y-6 p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#635BFF]">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              {care
                ? "CMS Care"
                : online
                  ? "CMS Online"
                  : modules
                    ? "CMS Modules Byound"
                    : "CMS Formations Byound"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900">
            {care
              ? "Formations Care"
              : online
                ? "Formations Online"
                : modules
                  ? "Gestion des modules"
                  : "Gestion des formations"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {care
              ? "Catalogue Byound Care : formations destinées aux patients, familles et coachs."
              : online
              ? "Reprenez toutes les formations accessibles aux particuliers : programme, durée, prix et prochaines dates."
              : modules
                ? "Même fiche que le catalogue (objectifs, prérequis, programme). Import JSON / Excel pour aller plus vite."
                : "Créez des fiches formation professionnelles — structure publique, sans contenu LMS."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCreate()}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7B74FF] disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {modules ? "Nouveau module" : "Nouvelle formation"}
          </button>
          <button
            type="button"
            onClick={() => void handleExportCatalog()}
            disabled={exporting || loading || !courses.length}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {modules ? "Exporter modules" : "Exporter catalogue"}
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept=".json,.xlsx,.xls,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
            }}
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            disabled={importing}
            title={
              modules
                ? "Importer 1 ou plusieurs modules (.json / .xlsx)"
                : "Importer 1 ou plusieurs formations (.json / .xlsx)"
            }
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Importer JSON / Excel
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}
      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#635BFF]/40"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                {d === "all" ? "Tous les domaines" : d}
              </option>
            ))}
          </select>
          <p className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Qualiopi OK
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> En cours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Rien
            </span>
          </p>
          <div className="max-h-[60vh] space-y-1 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-2">
            {loading ? (
              <p className="p-4 text-sm text-gray-400">Chargement…</p>
            ) : (
              filtered.map((course) => {
                const tone = qualiopiFicheStatusTone(assessQualiopiFicheCompliance(course));
                const dot = QUALIOPI_FICHE_STATUS_DOT[tone];
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedId(course.id)}
                    className={cn(
                      "w-full rounded-xl px-3 py-3 text-left transition",
                      selectedId === course.id ? "bg-[#635BFF]/10 text-[#635BFF]" : "hover:bg-gray-50",
                    )}
                  >
                    <p className="flex items-center gap-2 text-sm font-semibold" title={dot.label}>
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: dot.color }}
                        aria-label={dot.label}
                      />
                      <span className="min-w-0 truncate">{course.title}</span>
                    </p>
                    <p className="pl-[18px] text-xs text-gray-400">{course.domain ?? course.slug}</p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main className="min-w-0">
          {!selected || !state ? (
            <div className="flex min-h-[400px] items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 text-sm text-gray-400">
              Sélectionnez ou créez une formation
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="flex flex-wrap gap-1">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "rounded-lg px-3 py-2 text-sm font-medium transition",
                        tab === t.id ? "bg-[#635BFF] text-white" : "text-gray-600 hover:bg-gray-100",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => setAiModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/8 px-3 py-2 text-xs font-semibold text-[#635BFF] disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Générer avec l&apos;IA
                  </button>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void runAiImprove()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Améliorer
                  </button>
                  <Link
                    href={
                      online
                        ? "/edge-lab/online/formations"
                        : edgeMarketingHref(
                            `/business/formations/${encodeURIComponent(state.slug || "formation")}`,
                          )
                    }
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Aperçu <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    Supprimer
                  </button>
                </div>
              </div>

              {tab === "general" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm sm:col-span-2">
                    <span className="mb-1 block font-medium text-gray-700">Titre</span>
                    <input className={INPUT} value={state.title} onChange={(e) => patch("title", e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Slug</span>
                    <input className={INPUT} value={state.slug} onChange={(e) => patch("slug", e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Domaine</span>
                    <input className={INPUT} value={state.domain} onChange={(e) => patch("domain", e.target.value)} />
                  </label>
                  <div className="sm:col-span-2">
                    <TrainingMediaUploader
                      courseId={selected.id}
                      value={state.cover_url}
                      onChange={(url) => patch("cover_url", url)}
                      label="Cover"
                      kind="cover"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={state.is_active}
                      onChange={(e) => patch("is_active", e.target.checked)}
                    />
                    {online
                      ? "Visible dans Formations courtes"
                      : modules
                        ? "Module actif (proposé aux entreprises pour assembler un parcours)"
                        : "Formation active (visible sur le site public)"}
                  </label>
                </div>
              )}

              {tab === "content" && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-[#635BFF]/20 bg-[#635BFF]/5 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-[#635BFF]">
                          <ClipboardList className="h-4 w-4" />
                          Test de positionnement
                        </p>
                        <p className="mt-1 text-xs text-gray-600">
                          {hasCoursePositionnement
                            ? `Actif pour cette formation${positionnementTitle ? ` — ${positionnementTitle}` : ""}. Les apprenants le reçoivent à J-3.`
                            : "Recommandé Qualiopi : créez un test adapté aux objectifs de cette formation (sinon gabarit global)."}
                        </p>
                        <p className="mt-2 text-[11px] text-gray-500">
                          Éval. à chaud / à froid : gabarit unique pour toutes les formations — pas besoin d&apos;en
                          créer un par fiche.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={positionnementBusy}
                          onClick={() => void handleCreatePositionnement()}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#635BFF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7B74FF] disabled:opacity-50"
                        >
                          {positionnementBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ClipboardList className="h-3.5 w-3.5" />
                          )}
                          {hasCoursePositionnement
                            ? "Régénérer le positionnement"
                            : "Créer un test de positionnement"}
                        </button>
                        {selected ? (
                          <a
                            href={`/a/preview?kind=positionnement&courseId=${encodeURIComponent(selected.id)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Voir comme l&apos;apprenant
                          </a>
                        ) : null}
                        {hasCoursePositionnement ? (
                          <button
                            type="button"
                            onClick={() => setEditingPositionnement((v) => !v)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                          >
                            {editingPositionnement ? "Fermer l'éditeur" : "Modifier"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {editingPositionnement && selected && hasCoursePositionnement ? (
                      <PositionnementQuestionsEditor
                        courseId={selected.id}
                        initialTitle={positionnementTitle || "Test de positionnement"}
                        initialQuestions={positionnementQuestions}
                        onCancel={() => setEditingPositionnement(false)}
                        onSaved={(title) => {
                          setPositionnementTitle(title);
                          setEditingPositionnement(false);
                          setMessage("Test de positionnement mis à jour.");
                          void loadPositionnement(selected.id);
                        }}
                      />
                    ) : null}
                    <p className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-500">
                      <a
                        href="/a/preview?kind=eval_chaud"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-gray-800"
                      >
                        Aperçu éval. à chaud
                      </a>
                      <a
                        href="/a/preview?kind=eval_froid"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-gray-800"
                      >
                        Aperçu éval. à froid
                      </a>
                      <a
                        href="/a/preview?kind=eval_formateur"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-gray-800"
                      >
                        Aperçu satisfaction formateur
                      </a>
                    </p>
                  </div>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Description courte</span>
                    <textarea className={TEXTAREA} value={state.short_description} onChange={(e) => patch("short_description", e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Description longue (présentation)</span>
                    <textarea className={`${TEXTAREA} min-h-[160px]`} value={state.long_description} onChange={(e) => patch("long_description", e.target.value)} />
                  </label>
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div id="qualiopi-field-objectives">
                      <TrainingLinesEditor label="Objectifs" items={state.objectives} onChange={(v) => patch("objectives", v)} />
                    </div>
                    <TrainingLinesEditor label="Compétences acquises" items={state.skills} onChange={(v) => patch("skills", v)} />
                    <TrainingLinesEditor label="Pourquoi choisir" items={state.why_choose} onChange={(v) => patch("why_choose", v)} />
                    <TrainingLinesEditor label="Bénéfices" items={state.benefits} onChange={(v) => patch("benefits", v)} />
                    <TrainingLinesEditor label="Cas pratiques" items={state.case_studies} onChange={(v) => patch("case_studies", v)} />
                    <TrainingLinesEditor label="Livrables" items={state.deliverables} onChange={(v) => patch("deliverables", v)} />
                    <TrainingLinesEditor label="Méthodologie" items={state.methodology} onChange={(v) => patch("methodology", v)} />
                    <TrainingLinesEditor label="Public cible" items={state.audience} onChange={(v) => patch("audience", v)} />
                  </div>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Prérequis</span>
                    <textarea className={TEXTAREA} value={state.prerequisites} onChange={(e) => patch("prerequisites", e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Durée</span>
                    <input className={INPUT} value={state.duration} onChange={(e) => patch("duration", e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Niveau</span>
                    <input className={INPUT} value={state.level} onChange={(e) => patch("level", e.target.value)} />
                  </label>
                  <TrainingLinesEditor
                    label="Formats (Présentiel, Distanciel, Blended, Sur mesure)"
                    items={state.formats}
                    onChange={(v) => patch("formats", v)}
                  />

                  <div className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-5">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Qualiopi — informations fiche</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Indicateurs 1 et 2 — champs visibles sur la fiche publique et le one-pager auditeur.
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label id="qualiopi-field-recognition_type" className="block text-sm">
                        <span className="mb-1 block font-medium text-gray-800">Type de reconnaissance</span>
                        <select
                          className={QUALIOPI_INPUT}
                          value={state.recognition_type}
                          onChange={(e) => patch("recognition_type", e.target.value)}
                        >
                          <option value="">— Choisir —</option>
                          {QUALIOPI_RECOGNITION_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm">
                        <span className="mb-1 block font-medium text-gray-800">Précision reconnaissance</span>
                        <input
                          className={QUALIOPI_INPUT}
                          value={state.recognition_detail}
                          onChange={(e) => patch("recognition_detail", e.target.value)}
                          placeholder="Ex. Open Badge « Leader Expert »"
                        />
                      </label>
                      <label id="qualiopi-field-pedagogical_modality" className="block text-sm sm:col-span-2">
                        <span className="mb-1 block font-medium text-gray-800">Modalité pédagogique</span>
                        <select
                          className={QUALIOPI_INPUT}
                          value={state.pedagogical_modality}
                          onChange={(e) => patch("pedagogical_modality", e.target.value)}
                        >
                          <option value="">— Choisir —</option>
                          {QUALIOPI_PEDAGOGICAL_MODALITIES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label id="qualiopi-field-pedagogical_modality_detail" className="block text-sm sm:col-span-2">
                        <span className="mb-1 block font-medium text-gray-800">
                          Description des modalités pédagogiques
                        </span>
                        <p className="mb-1.5 text-[12px] leading-snug text-gray-500">
                          Texte standard OF — choisissez la formulation adaptée au déroulé.
                        </p>
                        <select
                          className={QUALIOPI_INPUT}
                          value={modalityDetailOptionId(state.pedagogical_modality_detail)}
                          onChange={(e) => {
                            const opt = QUALIOPI_MODALITY_DETAIL_OPTIONS.find(
                              (o) => o.id === e.target.value,
                            );
                            patch("pedagogical_modality_detail", opt?.text ?? "");
                          }}
                        >
                          <option value="">— Choisir —</option>
                          {QUALIOPI_MODALITY_DETAIL_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        {state.pedagogical_modality_detail.trim() ? (
                          <p className="mt-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-[12px] leading-relaxed text-gray-600">
                            {state.pedagogical_modality_detail}
                          </p>
                        ) : null}
                      </label>
                      <div id="qualiopi-field-financing_modalities" className="sm:col-span-2">
                        <p className="mb-1 text-sm font-medium text-gray-800">Financements possibles</p>
                        <p className="mb-2 text-[12px] text-gray-500">
                          Sélectionnez une ou plusieurs options affichées sur la fiche.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {QUALIOPI_FINANCING_OPTIONS.map((opt) => {
                            const selected = new Set(
                              state.financing_modalities
                                .split(/\s*[·,;]\s*/)
                                .map((s) => s.trim())
                                .filter(Boolean),
                            );
                            const on = selected.has(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  const next = new Set(selected);
                                  if (on) next.delete(opt);
                                  else next.add(opt);
                                  patch(
                                    "financing_modalities",
                                    Array.from(next).join(" · "),
                                  );
                                }}
                                className={cn(
                                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                                  on
                                    ? "border-[#635BFF] bg-[#635BFF] text-white"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-[#635BFF]/40",
                                )}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <label className="block text-sm sm:col-span-2">
                        <span className="mb-1 block font-medium text-gray-800">
                          Méthode de calcul des indicateurs de résultats
                          <span className="ml-1 font-normal text-gray-500">(optionnel)</span>
                        </span>
                        <p className="mb-1.5 text-[12px] leading-snug text-gray-500">
                          Comment vous calculez satisfaction, réussite, etc. sur <strong>cette</strong>{" "}
                          fiche. Laissez vide pour reprendre la méthode globale OF (Paramètres).
                        </p>
                        <textarea
                          className={QUALIOPI_TEXTAREA}
                          value={state.results_method_override}
                          onChange={(e) => patch("results_method_override", e.target.value)}
                          placeholder="Ex. Satisfaction = moyenne des évals à chaud sur 12 mois glissants."
                          rows={2}
                        />
                      </label>
                    </div>
                  </div>

                  <TrainingFaqEditor items={state.faq} onChange={(v) => patch("faq", v)} />
                  <div>
                    <TrainingLinesEditor
                      label="Illustrations (URLs après upload)"
                      items={state.illustrations}
                      onChange={(v) => patch("illustrations", v)}
                    />
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {state.illustrations.map((url, i) =>
                        url ? (
                          <div key={i} className="relative aspect-video overflow-hidden rounded-xl border border-gray-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="h-full w-full object-cover" />
                          </div>
                        ) : null,
                      )}
                    </div>
                    <div className="mt-3">
                      <TrainingMediaUploader
                        courseId={selected.id}
                        value=""
                        onChange={(url) => patch("illustrations", [...state.illustrations.filter(Boolean), url])}
                        label="Ajouter une illustration"
                        kind="illustration"
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === "program" && (
                <TrainingProgramBuilder
                  sections={state.program_structure}
                  onChange={(v) => patch("program_structure", v)}
                  onAiGenerate={() => void runAiProgram()}
                  aiGenerating={generating}
                  lmsCourseId={selected.lms_course_id ?? null}
                  lmsConverting={lmsConverting}
                  onCreateLmsCourse={() => void convertToLmsCourse(false)}
                  onOpenLmsCourse={() => {
                    const id = selected.lms_course_id;
                    if (id) router.push(`/super/studio/formations/${id}/structure`);
                  }}
                  onRecreateLmsCourse={() => {
                    if (
                      window.confirm(
                        "Créer un nouveau brouillon LMS et remplacer le lien actuel ? L'ancienne formation LMS n'est pas supprimée.",
                      )
                    ) {
                      void convertToLmsCourse(true);
                    }
                  }}
                />
              )}

              {tab === "trainers" && (
                <div className="space-y-8">
                  <TrainingInstructorsPicker
                    courseId={selected.id}
                    instructors={state.instructors}
                    onChange={(v) => patch("instructors", v)}
                  />
                  <TrainingOpenBadgePicker
                    badgeClassId={state.badge_class_id}
                    badgeName={state.badge_name}
                    onSelect={({ id, name }) => {
                      patch("badge_class_id", id);
                      patch("badge_name", name);
                    }}
                    onClear={() => {
                      patch("badge_class_id", null);
                      patch("badge_name", "");
                    }}
                  />
                </div>
              )}

              {tab === "page" && (
                <TrainingPageBlocksEditor
                  blocks={state.page_blocks}
                  onChange={(v) => patch("page_blocks", v)}
                />
              )}

              {tab === "pricing" && (
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={state.price_on_quote}
                      onChange={(e) => patch("price_on_quote", e.target.checked)}
                      className="h-4 w-4 accent-[#635BFF]"
                    />
                    <span className="font-medium text-gray-700">
                      Afficher « Sur devis » (Qualiopi) — masque les montants publics
                    </span>
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Prix inter (€ HT / participant)</span>
                    <input
                      className={INPUT}
                      type="number"
                      value={state.inter_price}
                      disabled={state.price_on_quote}
                      onChange={(e) => patch("inter_price", e.target.value)}
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Prix intra (€ HT / groupe)</span>
                    <input
                      className={INPUT}
                      type="number"
                      value={state.intra_price}
                      disabled={state.price_on_quote}
                      onChange={(e) => patch("intra_price", e.target.value)}
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Max participants intra</span>
                    <input className={INPUT} type="number" value={state.max_intra_participants} onChange={(e) => patch("max_intra_participants", e.target.value)} />
                  </label>
                  <div className="sm:col-span-2">
                    <TrainingSessionsEditor sessions={state.sessions} onChange={(v) => patch("sessions", v)} />
                  </div>
                </div>
              )}

              {tab === "seo" && (
                <div className="space-y-4">
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Meta description</span>
                    <textarea className={TEXTAREA} value={state.meta_description} onChange={(e) => patch("meta_description", e.target.value)} />
                  </label>
                  <TrainingLinesEditor label="Mots-clés SEO" items={state.seo_tags} onChange={(v) => patch("seo_tags", v)} />
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
    </>
  );
}
