"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, DollarSign, ExternalLink, Loader2, Filter, CalendarClock, AlertTriangle, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  computePipelineRevenueCents,
  DEPRECATED_PIPELINE_STAGE_SLUGS,
  BTOB_CATALOGUE_STAGE_SLUG,
  SIGNED_DEAL_STAGES_FOR_FORMATIONS,
  formatDealAmount,
  shouldShowRevenueBar,
  type PipelineDeal,
  type PipelineStage,
  type PipelineType,
} from "@/lib/crm/pipeline-shared";
import { computeCaPotentielCents } from "@/lib/crm/pipeline-opportunity-ca";
import {
  parseQuotedProducts,
  resolvePartyKind,
  type PipelineQuotedProductLine,
} from "@/lib/crm/pipeline-quoted-products";
import { Badge } from "@/components/ui/badge";
import { RefreshCw } from "lucide-react";
import {
  isNextActionOverdue,
  priorityBadgeClass,
  sectorBadgeClass,
} from "@/lib/crm/pipeline-btob-commercial-options";
import {
  commercialFromDeal,
  commercialToPayload,
  emptyBtobCommercial,
  type BtobCommercialFormState,
} from "./pipeline-btob-commercial-fields";
import { fetchSiretCompany } from "@/lib/ecole/fetch-siret-company";
import {
  DEFAULT_PIPELINE_BTOB_OWNER_EMAIL,
  PIPELINE_BTOB_CONTACT_OWNERS,
  pipelineOwnerLabel,
} from "@/lib/crm/pipeline-btob-owners";
import { isJeromePicotEmail, JEROME_PICOT_EMAIL } from "@/lib/auth/jerome-picot";
import { Users } from "lucide-react";
import { PipelineCollapsibleSection } from "@/components/crm/pipeline-collapsible-section";
import { PipelineDealSheet, PipelineDealSheetFooter } from "@/components/crm/pipeline-deal-sheet";
import { CatalogueEmailOpenIndicator } from "@/components/crm/catalogue-email-open-indicator";
import { PipelineCatalogueEmailOverlay } from "@/components/crm/pipeline-catalogue-email-overlay";
import { PipelineDealCockpit, sanitizeHumanNotes } from "@/components/crm/pipeline-deal-cockpit";
import { CreateOrganisationModal } from "@/components/onboarding/create-organisation-modal";
import { canCreateOrganisation } from "@/lib/onboarding/deal-stages";
import { computeDealIntelligence } from "@/lib/crm/pipeline-deal-intelligence";
import { PipelineFranceMap } from "@/components/crm/pipeline-france-map";
import { PipelineB2bLayout } from "./pipeline-b2b-layout";
import { PipelineNafAnalytics } from "@/components/crm/pipeline-naf-analytics";
import { centroidFromZip, parseZipFromText, resolveAllDealGeoPoints } from "@/lib/crm/french-geo";
import { parseFetchJson } from "@/lib/api/parse-fetch-json";

type DealForm = {
  id?: string;
  stage_slug: string;
  contact_owner_email: string;
  siret: string;
  siren: string;
  naf_code: string;
  opco_name: string;
  company_name: string;
  contact_first_name: string;
  contact_last_name: string;
  contact_civility: string;
  email: string;
  phone: string;
  amount: string;
  opportunity_type: string;
  party_kind: "prospect" | "prescripteur";
  notes: string;
  city: string;
  zip_code: string;
  company_creation_date: string;
  organization_id?: string | null;
  quoted_course_ids: string[];
  quoted_products: PipelineQuotedProductLine[];
};

const emptyDeal = (stage: string): DealForm => ({
  stage_slug: stage,
  contact_owner_email: DEFAULT_PIPELINE_BTOB_OWNER_EMAIL,
  siret: "",
  siren: "",
  naf_code: "",
  opco_name: "",
  company_name: "",
  contact_first_name: "",
  contact_last_name: "",
  contact_civility: "",
  email: "",
  phone: "",
  amount: "",
  opportunity_type: "autre",
  party_kind: "prospect",
  notes: "",
  city: "",
  zip_code: "",
  company_creation_date: "",
  organization_id: null,
  quoted_course_ids: [],
  quoted_products: [],
});

function formatDealContactName(deal: PipelineDeal): string {
  return [deal.contact_last_name, deal.contact_first_name].filter(Boolean).join(" ").trim();
}

export type PipelineBoardHandle = {
  openCreateProspect: () => void;
};

export const PipelineBoardClient = forwardRef<
  PipelineBoardHandle,
  {
    pipelineType: PipelineType;
    currentUserEmail: string | null;
    stageList?: PipelineStage[];
  }
>(function PipelineBoardClient({ pipelineType, currentUserEmail, stageList }, ref) {
  const isBtoc = pipelineType === "btoc";
  const defaultStage = isBtoc ? "inscription" : "a_appeler";
  const normUserEmail = currentUserEmail?.trim().toLowerCase() ?? null;
  const isJerome = isJeromePicotEmail(normUserEmail);

  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [deals, setDeals] = useState<PipelineDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<DealForm>(emptyDeal(defaultStage));
  const [commercial, setCommercial] = useState<BtobCommercialFormState>(emptyBtobCommercial());
  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);
  const [editingDealMeta, setEditingDealMeta] = useState<{
    created_at?: string;
    updated_at?: string;
    catalog_email_sent_at?: string | null;
    catalog_email_opened_at?: string | null;
    company_size?: string | null;
    interests?: string[] | null;
  }>({});
  const [stageLabelDraft, setStageLabelDraft] = useState("");
  const [siretLoading, setSiretLoading] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [nextActionFilter, setNextActionFilter] = useState<"all" | "only_with_date">("all");
  const [aiProspectSummary, setAiProspectSummary] = useState<string | null>(null);
  const [aiProspectSummaryAt, setAiProspectSummaryAt] = useState<string | null>(null);
  const [generatingAiSummary, setGeneratingAiSummary] = useState(false);
  const [originalStageSlug, setOriginalStageSlug] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [trashConfirm, setTrashConfirm] = useState(false);
  const [catalogueOverlayOpen, setCatalogueOverlayOpen] = useState(false);
  const [catalogueOverlayDeal, setCatalogueOverlayDeal] = useState<PipelineDeal | null>(null);
  const [pendingStageSlug, setPendingStageSlug] = useState<string | null>(null);
  const [saveAfterCatalogue, setSaveAfterCatalogue] = useState(false);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [createOrgDeal, setCreateOrgDeal] = useState<PipelineDeal | null>(null);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      const sync = isBtoc ? "&sync=1" : "";
      const res = await fetch(`/api/super-admin/crm/pipeline?type=${pipelineType}${sync}`);
      const json = await parseFetchJson<{ error?: string; stages?: PipelineStage[]; deals?: PipelineDeal[] }>(res);
      if (!res.ok) throw new Error(json.error);
      setStages(json.stages ?? []);
      setDeals(json.deals ?? []);
    } catch (e) {
      if (!opts?.silent) toast.error(e instanceof Error ? e.message : "Chargement impossible");
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [pipelineType, isBtoc]);

  useEffect(() => {
    if (isBtoc) return;
    // Par défaut: Jérôme voit ses deals uniquement; Timmy voit tout.
    if (isJerome) setOwnerFilter(JEROME_PICOT_EMAIL);
    else setOwnerFilter("all");
  }, [isBtoc, isJerome]);

  const updateOffer = useCallback(async (id: string, offers: { offers_business: boolean; offers_school: boolean }) => {
    setDeals((current) => current.map((deal) => deal.id === id ? { ...deal, ...offers } : deal));
    const response = await fetch(`/api/super-admin/crm/pipeline/deals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(offers),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      toast.error(result.error || "Enregistrement impossible");
      void load({ silent: true });
    }
  }, [load]);

  useEffect(() => {
    void load();
  }, [load]);

  // Rafraîchit discrètement les ouvertures d'email catalogue.
  useEffect(() => {
    if (isBtoc) return;
    const hasPendingOpen = deals.some(
      (d) => d.catalog_email_sent_at && !d.catalog_email_opened_at,
    );
    if (!hasPendingOpen) return;
    const timer = window.setInterval(() => void load({ silent: true }), 45_000);
    return () => window.clearInterval(timer);
  }, [deals, isBtoc, load]);

  useEffect(() => {
    const onCrmUpdated = () => void load();
    window.addEventListener("crm-updated", onCrmUpdated);
    return () => window.removeEventListener("crm-updated", onCrmUpdated);
  }, [load]);

  const runBtocSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/super-admin/crm/pipeline/sync-btoc", { method: "POST" });
      const json = await parseFetchJson<{ error?: string; synced?: number }>(res);
      if (!res.ok) throw new Error(json.error);
      toast.success(`Synchronisation particuliers : ${json.synced ?? 0} contact(s)`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sync impossible");
    } finally {
      setSyncing(false);
    }
  };

  const visibleStages = useMemo(
    () => {
      const source = stageList?.length ? stageList : stages;
      return source.filter(
        (s) => !DEPRECATED_PIPELINE_STAGE_SLUGS.includes(
          s.slug as (typeof DEPRECATED_PIPELINE_STAGE_SLUGS)[number],
        ),
      );
    },
    [stageList, stages],
  );

  const dealsByStage = useMemo(() => {
    const map = new Map<string, PipelineDeal[]>();
    for (const s of visibleStages) map.set(s.slug, []);
    for (const d of deals) {
      const list = map.get(d.stage_slug) ?? [];
      list.push(d);
      map.set(d.stage_slug, list);
    }
    return map;
  }, [visibleStages, deals]);

  const filteredDeals = useMemo(() => {
    if (isBtoc) return deals;
    let list = deals;
    if (ownerFilter !== "all") {
      const norm = ownerFilter.trim().toLowerCase();
      list = list.filter((d) => {
        const owner = (d.contact_owner_email ?? "").trim().toLowerCase();
        if (isJeromePicotEmail(norm)) return isJeromePicotEmail(owner);
        return owner === norm;
      });
    }
    if (nextActionFilter === "only_with_date") {
      list = list.filter((d) => Boolean(d.next_action_date));
    }
    return list;
  }, [deals, isBtoc, ownerFilter, nextActionFilter]);

  const filteredDealsByStage = useMemo(() => {
    const map = new Map<string, PipelineDeal[]>();
    for (const s of visibleStages) map.set(s.slug, []);
    for (const d of filteredDeals) {
      const list = map.get(d.stage_slug) ?? [];
      list.push(d);
      map.set(d.stage_slug, list);
    }
    return map;
  }, [visibleStages, filteredDeals]);

  const showCa = !isBtoc && shouldShowRevenueBar(filteredDeals);
  const caTotal = computePipelineRevenueCents(filteredDeals);
  const propositionCa = !isBtoc ? computeCaPotentielCents(filteredDeals) : { cents: 0, count: 0 };

  const kpis = useMemo(() => {
    if (isBtoc) return null;
    const totalProspects = filteredDeals.length;
    const myProspects = normUserEmail
      ? filteredDeals.filter((d) => {
          const owner = (d.contact_owner_email ?? "").trim().toLowerCase();
          if (isJeromePicotEmail(normUserEmail)) return isJeromePicotEmail(owner);
          return owner === normUserEmail;
        }).length
      : 0;
    const overdue = filteredDeals.filter((d) => isNextActionOverdue(d.next_action_date)).length;
    const today = new Date().toISOString().slice(0, 10);
    const actionsToday = filteredDeals.filter((d) => (d.next_action_date ?? "").slice(0, 10) === today).length;
    const actionsWithDate = filteredDeals.filter((d) => Boolean(d.next_action_date)).length;
    const catalogueSent = filteredDeals.filter((d) => Boolean(d.catalog_email_sent_at)).length;
    const catalogueOpened = filteredDeals.filter(
      (d) => Boolean(d.catalog_email_sent_at) && Boolean(d.catalog_email_opened_at),
    ).length;
    const openRatePct =
      catalogueSent > 0 ? Math.round((catalogueOpened / catalogueSent) * 100) : null;
    return {
      totalProspects,
      myProspects,
      overdue,
      actionsToday,
      actionsWithDate,
      catalogueSent,
      catalogueOpened,
      openRatePct,
    };
  }, [filteredDeals, normUserEmail, isBtoc]);

  const nextActions = useMemo(() => {
    if (isBtoc) return [];
    const today = new Date().toISOString().slice(0, 10);
    return filteredDeals
      .filter((d) => Boolean(d.next_action_date) && Boolean(d.next_action))
      .map((d) => ({
        id: d.id,
        company: d.company_name,
        owner: d.contact_owner_email ?? null,
        nextAction: d.next_action ?? "",
        date: (d.next_action_date ?? "").slice(0, 10),
        isOverdue: (d.next_action_date ?? "") < today,
        stage: d.stage_slug,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);
  }, [filteredDeals, isBtoc]);

  const geoPointsCount = useMemo(
    () => resolveAllDealGeoPoints(filteredDeals).length,
    [filteredDeals],
  );

  const nafCount = useMemo(
    () => filteredDeals.filter((d) => d.naf_code?.trim()).length,
    [filteredDeals],
  );

  const handleQuoteTotalChange = useCallback((cents: number) => {
    if (cents <= 0) return;
    setForm((f) => {
      const next = String(cents / 100);
      if (f.amount === next) return f;
      return { ...f, amount: next };
    });
  }, []);

  const intelligenceInput = useMemo(
    () => ({
      stage_slug: form.stage_slug,
      company_name: form.company_name,
      contact_first_name: form.contact_first_name,
      email: form.email || null,
      phone: form.phone || null,
      amount_cents: form.amount ? Math.round(Number.parseFloat(form.amount) * 100) : 0,
      created_at: editingDealMeta.created_at ?? null,
      updated_at: editingDealMeta.updated_at ?? null,
      catalog_email_sent_at: editingDealMeta.catalog_email_sent_at ?? null,
      quoted_course_ids: form.quoted_course_ids,
      decision_maker_identified: commercial.decision_maker_identified,
      decision_maker_name: commercial.decision_maker_name,
      champion_name: commercial.champion_name,
      blocker_name: commercial.blocker_name,
      finance_contact: commercial.finance_contact,
      engagement_score: commercial.engagement_score,
      last_contact_date: commercial.last_contact_date || null,
      next_action: commercial.next_action || null,
      next_action_date: commercial.next_action_date || null,
      estimated_budget: commercial.estimated_budget || null,
      estimated_users: commercial.estimated_users ? Number(commercial.estimated_users) : null,
      employee_count: commercial.employee_count || null,
      contact_role: commercial.contact_role || null,
      contact_linkedin: commercial.contact_linkedin || null,
      lost_reason: commercial.lost_reason || null,
    }),
    [form, commercial, editingDealMeta],
  );

  const openCreate = (stageSlug: string) => {
    setForm(emptyDeal(stageSlug));
    setCommercial(emptyBtobCommercial());
    setEditingDealMeta({});
    setOriginalStageSlug(stageSlug);
    setAiProspectSummary(null);
    setAiProspectSummaryAt(null);
    setMenuOpen(false);
    setTrashConfirm(false);
    setDialogOpen(true);
  };

  useImperativeHandle(ref, () => ({
    openCreateProspect: () => openCreate(defaultStage),
  }));

  const openEdit = (deal: PipelineDeal) => {
    setForm({
      id: deal.id,
      stage_slug: deal.stage_slug,
      contact_owner_email: deal.contact_owner_email ?? DEFAULT_PIPELINE_BTOB_OWNER_EMAIL,
      siret: deal.siret ?? "",
      siren: deal.siren ?? "",
      naf_code: deal.naf_code ?? "",
      opco_name: deal.opco_name ?? "",
      company_name: deal.company_name,
      contact_first_name: deal.contact_first_name,
      contact_last_name: deal.contact_last_name ?? "",
      contact_civility: deal.contact_civility ?? "",
      email: deal.email ?? "",
      phone: deal.phone ?? "",
      amount: deal.amount_cents ? String(deal.amount_cents / 100) : "",
      opportunity_type: deal.opportunity_type ?? "autre",
      party_kind: resolvePartyKind(deal),
      notes: sanitizeHumanNotes(deal.notes) || "",
      city: deal.city ?? "",
      zip_code: deal.zip_code ?? "",
      company_creation_date: (deal.company_creation_date ?? "") as string,
      organization_id: deal.organization_id ?? null,
      quoted_course_ids: deal.quoted_course_ids ?? [],
      quoted_products: parseQuotedProducts(deal.quoted_products),
    });
    setCommercial(commercialFromDeal(deal));
    setEditingDealMeta({
      created_at: deal.created_at,
      updated_at: deal.updated_at,
      catalog_email_sent_at: deal.catalog_email_sent_at,
      catalog_email_opened_at: deal.catalog_email_opened_at,
      company_size: deal.company_size ?? null,
      interests: deal.interests ?? null,
    });
    setOriginalStageSlug(deal.stage_slug);
    setAiProspectSummary(deal.ai_prospect_summary ?? null);
    setAiProspectSummaryAt(deal.ai_prospect_summary_at ?? null);
    setMenuOpen(false);
    setTrashConfirm(false);
    setDialogOpen(true);
  };

  const shouldPromptCatalogueEmail = (deal: PipelineDeal, targetStage: string) => {
    if (isBtoc) return false;
    if (targetStage !== BTOB_CATALOGUE_STAGE_SLUG) return false;
    if (deal.stage_slug === BTOB_CATALOGUE_STAGE_SLUG) return false;
    if (deal.catalog_email_sent_at) return false;
    return true;
  };

  const openCatalogueOverlay = (deal: PipelineDeal, targetStage: string) => {
    setCatalogueOverlayDeal(deal);
    setPendingStageSlug(targetStage);
    setCatalogueOverlayOpen(true);
  };

  const generateAiSummary = async () => {
    if (!form.id) {
      toast.error("Enregistrez la fiche avant de générer la synthèse IA.");
      return;
    }
    setGeneratingAiSummary(true);
    try {
      const res = await fetch(`/api/super-admin/crm/pipeline/deals/${form.id}/ai-summary`, {
        method: "POST",
      });
      const json = await parseFetchJson<{ error?: string; summary?: string; generated_at?: string }>(res);
      if (!res.ok) throw new Error(json.error);
      setAiProspectSummary(json.summary ?? null);
      setAiProspectSummaryAt(json.generated_at ?? new Date().toISOString());
      toast.success("Synthèse IA globale générée");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Synthèse IA impossible");
    } finally {
      setGeneratingAiSummary(false);
    }
  };

  const lookupSiret = async () => {
    const digits = form.siret.replace(/\s/g, "");
    if (digits.length !== 14) {
      toast.error("Saisissez un SIRET à 14 chiffres.");
      return;
    }
    setSiretLoading(true);
    const res = await fetchSiretCompany(digits);
    setSiretLoading(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const d = res.data;
    const location = [d.address, d.zip_code, d.city].filter(Boolean).join(", ");
    setForm((prev) => ({
      ...prev,
      siret: d.siret,
      siren: d.siren,
      naf_code: d.naf_code,
      opco_name: d.opco_name,
      company_name: d.company_name || prev.company_name,
      city: d.city ?? prev.city,
      zip_code: d.zip_code ?? prev.zip_code,
      company_creation_date: d.creation_date ?? prev.company_creation_date,
    }));
    setCommercial((prev) => ({
      ...prev,
      location: location || prev.location,
      sector: d.sector || prev.sector,
      employee_count: d.tranche_effectif || prev.employee_count,
      why_target: d.sector ? (prev.why_target || `Secteur : ${d.sector}`) : prev.why_target,
    }));
    toast.success("Fiche entreprise récupérée.");
  };

  const saveDeal = async () => {
    if (!form.company_name.trim()) {
      toast.error("Nom de l'entreprise requis");
      return;
    }

    if (
      !isBtoc &&
      form.id &&
      form.stage_slug === BTOB_CATALOGUE_STAGE_SLUG &&
      originalStageSlug !== BTOB_CATALOGUE_STAGE_SLUG &&
      !editingDealMeta.catalog_email_sent_at
    ) {
      const dealFromForm = deals.find((d) => d.id === form.id);
      if (dealFromForm) {
        openCatalogueOverlay(
          {
            ...dealFromForm,
            company_name: form.company_name,
            contact_first_name: form.contact_first_name,
            contact_last_name: form.contact_last_name,
            contact_civility: form.contact_civility || null,
            email: form.email || null,
          },
          BTOB_CATALOGUE_STAGE_SLUG,
        );
        setSaveAfterCatalogue(true);
        return;
      }
    }

    const zip =
      form.zip_code.trim()
      || parseZipFromText(commercial.location)
      || parseZipFromText(form.city)
      || null;
    const centroid = zip ? centroidFromZip(zip) : null;
    const nba = computeDealIntelligence(intelligenceInput).nextBestAction;
    const payload = {
      stage_slug: form.stage_slug,
      contact_owner_email: form.contact_owner_email || null,
      siret: form.siret || null,
      siren: form.siren || null,
      naf_code: form.naf_code || null,
      opco_name: form.opco_name || null,
      company_name: form.company_name,
      contact_first_name: form.contact_first_name,
      contact_last_name: form.contact_last_name || null,
      contact_civility: form.contact_civility || null,
      email: form.email || null,
      phone: form.phone || null,
      city: form.city.trim() || null,
      zip_code: zip,
      latitude: centroid?.lat ?? null,
      longitude: centroid?.lng ?? null,
      quoted_course_ids: form.quoted_course_ids,
      company_creation_date: form.company_creation_date || null,
      amount: form.amount,
      opportunity_type: form.opportunity_type || "autre",
      party_kind: form.party_kind || "prospect",
      quoted_products: form.quoted_products ?? [],
      notes: form.notes || null,
      contact_linkedin: commercial.contact_linkedin || null,
      company_linkedin: commercial.company_linkedin || null,
      next_best_action: nba,
      ...(!isBtoc ? commercialToPayload(commercial) : {}),
    };

    try {
      if (form.id) {
        const res = await fetch(`/api/super-admin/crm/pipeline/deals/${form.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, pipeline_type: pipelineType }),
        });
        const json = await parseFetchJson<{ error?: string; deal?: PipelineDeal }>(res);
        if (!res.ok) throw new Error(json.error);
      } else {
        const res = await fetch("/api/super-admin/crm/pipeline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, pipeline_type: pipelineType }),
        });
        const json = await parseFetchJson<{ error?: string; deal?: PipelineDeal }>(res);
        if (!res.ok) throw new Error(json.error);
      }
      setDialogOpen(false);
      await load();
      toast.success("Enregistré");
      if (
        !isBtoc &&
        SIGNED_DEAL_STAGES_FOR_FORMATIONS.includes(
          form.stage_slug as (typeof SIGNED_DEAL_STAGES_FOR_FORMATIONS)[number]
        ) &&
        originalStageSlug !== form.stage_slug &&
        !SIGNED_DEAL_STAGES_FOR_FORMATIONS.includes(
          String(originalStageSlug) as (typeof SIGNED_DEAL_STAGES_FOR_FORMATIONS)[number]
        )
      ) {
        toast.success("Client ajouté à l’onglet Formations");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    }
  };

  const deleteDeal = async (id: string, opts?: { confirmed?: boolean }) => {
    if (!opts?.confirmed && !confirm("Supprimer cette carte ?")) return;
    const res = await fetch(`/api/super-admin/crm/pipeline/deals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Suppression impossible");
      return;
    }
    setDialogOpen(false);
    setMenuOpen(false);
    setTrashConfirm(false);
    await load();
  };

  const moveDeal = async (dealId: string, stageSlug: string) => {
    const deal = deals.find((d) => d.id === dealId);
    if (deal && shouldPromptCatalogueEmail(deal, stageSlug)) {
      openCatalogueOverlay(deal, stageSlug);
      return;
    }

    const res = await fetch(`/api/super-admin/crm/pipeline/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage_slug: stageSlug }),
    });
    if (!res.ok) {
      toast.error("Déplacement impossible");
      return;
    }
    const patched = (await res.json().catch(() => null)) as { deal?: PipelineDeal } | null;
    const nextDeal = patched?.deal ?? (deal ? { ...deal, stage_slug: stageSlug } : null);
    await load();
    if (
      !isBtoc &&
      nextDeal &&
      SIGNED_DEAL_STAGES_FOR_FORMATIONS.includes(
        stageSlug as (typeof SIGNED_DEAL_STAGES_FOR_FORMATIONS)[number]
      ) &&
      deal &&
      !SIGNED_DEAL_STAGES_FOR_FORMATIONS.includes(
        deal.stage_slug as (typeof SIGNED_DEAL_STAGES_FOR_FORMATIONS)[number]
      )
    ) {
      if (canCreateOrganisation(stageSlug, nextDeal.organization_id)) {
        toast.success("Deal gagné — créez le compte client pour piloter les formations");
        setCreateOrgDeal({ ...nextDeal, stage_slug: stageSlug });
        setCreateOrgOpen(true);
      } else if (nextDeal.organization_id) {
        toast.success("Compte client actif", {
          action: {
            label: "Ouvrir",
            onClick: () => {
              window.location.href = `/super/organisations/${nextDeal.organization_id}?tab=dossiers`;
            },
          },
        });
      } else {
        toast.success("Deal gagné — dossiers formation disponibles");
      }
    }
  };

  const handleCatalogueSent = async () => {
    await load();
    if (saveAfterCatalogue && form.id) {
      setSaveAfterCatalogue(false);
      const zip =
        form.zip_code.trim()
        || parseZipFromText(commercial.location)
        || parseZipFromText(form.city)
        || null;
      const centroid = zip ? centroidFromZip(zip) : null;
      const nba = computeDealIntelligence(intelligenceInput).nextBestAction;
      const payload = {
        stage_slug: BTOB_CATALOGUE_STAGE_SLUG,
        contact_owner_email: form.contact_owner_email || null,
        siret: form.siret || null,
        siren: form.siren || null,
        naf_code: form.naf_code || null,
        opco_name: form.opco_name || null,
        company_name: form.company_name,
        contact_first_name: form.contact_first_name,
        contact_last_name: form.contact_last_name || null,
        contact_civility: form.contact_civility || null,
        email: form.email || null,
        phone: form.phone || null,
        city: form.city.trim() || null,
        zip_code: zip,
        latitude: centroid?.lat ?? null,
        longitude: centroid?.lng ?? null,
        quoted_course_ids: form.quoted_course_ids,
        company_creation_date: form.company_creation_date || null,
        amount: form.amount,
        opportunity_type: form.opportunity_type || "autre",
        party_kind: form.party_kind || "prospect",
        quoted_products: form.quoted_products ?? [],
        notes: form.notes || null,
        contact_linkedin: commercial.contact_linkedin || null,
        company_linkedin: commercial.company_linkedin || null,
        next_best_action: nba,
        ...commercialToPayload(commercial),
      };
      try {
        const res = await fetch(`/api/super-admin/crm/pipeline/deals/${form.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, pipeline_type: pipelineType }),
        });
        const json = await parseFetchJson<{ error?: string; deal?: PipelineDeal }>(res);
        if (!res.ok) throw new Error(json.error);
        setDialogOpen(false);
        await load();
        toast.success("Enregistré");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Erreur");
      }
    }
    setPendingStageSlug(null);
    setCatalogueOverlayDeal(null);
  };

  const saveStageLabel = async () => {
    if (!editingStage || !stageLabelDraft.trim()) return;
    const res = await fetch(
      `/api/super-admin/crm/pipeline/stages/${editingStage.slug}?type=${pipelineType}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: stageLabelDraft }),
      },
    );
    const json = await parseFetchJson<{ error?: string }>(res);
    if (!res.ok) {
      toast.error(json.error ?? "Erreur");
      return;
    }
    setEditingStage(null);
    await load();
    toast.success("Étape mise à jour");
  };

  if (loading) {
    return <p className="text-sm text-gray-500 py-12 text-center">Chargement du pipeline…</p>;
  }

  const businessDeals = deals.filter((deal) => deal.offers_business !== false);

  return (
    <div className={isBtoc ? "space-y-4" : "flex h-full min-h-0 flex-col"}>
      {!isBtoc ? (
        <PipelineB2bLayout
          stages={visibleStages}
          deals={businessDeals}
          currentUserEmail={normUserEmail}
          onCreate={() => openCreate(defaultStage)}
          onCreateInStage={openCreate}
          onOpen={openEdit}
          onMove={(dealId, stageSlug) => void moveDeal(dealId, stageSlug)}
          onRename={(stage) => {
            setEditingStage(stage);
            setStageLabelDraft(stage.label);
          }}
        />
      ) : null}
      {isBtoc ? (
      <>
      {!isBtoc ? (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 shadow-sm">
              <Filter className="h-4 w-4 text-gray-500" />
              <select
                className="bg-transparent text-sm text-gray-900 outline-none"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
              >
                <option value="all">Tous</option>
                {PIPELINE_BTOB_CONTACT_OWNERS.map((o) => (
                  <option
                    key={o.email}
                    value={o.email}
                    disabled={isJerome && !isJeromePicotEmail(o.email) && o.email !== "timmydarcy44@gmail.com"}
                  >
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className={`rounded-2xl border px-3 py-2 text-sm shadow-sm transition ${
                nextActionFilter === "only_with_date"
                  ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() =>
                setNextActionFilter((v) => (v === "all" ? "only_with_date" : "all"))
              }
              title="Filtrer les cartes avec une prochaine action"
            >
              <CalendarClock className="mr-2 inline-block h-4 w-4" />
              Prochaines actions
            </button>
          </div>
        </div>
      ) : null}

      {kpis ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-4 text-white shadow-xl sm:px-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.28),transparent_55%)]" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200/80 sm:text-[11px]">Prospects</p>
                <Users className="h-4 w-4 text-indigo-300" />
              </div>
              <p className="mt-2 text-2xl font-bold sm:text-3xl">{kpis.totalProspects}</p>
              <p className="mt-1 text-xs text-slate-400">Selon le filtre</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 px-4 py-4 text-white shadow-xl sm:px-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_10%,rgba(139,92,246,0.25),transparent_55%)]" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80 sm:text-[11px]">Mes prospects</p>
                <Users className="h-4 w-4 text-violet-300" />
              </div>
              <p className="mt-2 text-2xl font-bold sm:text-3xl">{kpis.myProspects}</p>
              <p className="mt-1 text-xs text-slate-400">{currentUserEmail ? pipelineOwnerLabel(normUserEmail) : "—"}</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 px-4 py-4 text-white shadow-xl sm:px-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_40%_0%,rgba(16,185,129,0.28),transparent_55%)]" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80 sm:text-[11px]">
                  Ouverture mails
                </p>
                <Mail className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-2 text-2xl font-bold sm:text-3xl">
                {kpis.openRatePct == null ? "—" : `${kpis.openRatePct}%`}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {kpis.catalogueSent === 0
                  ? "Aucun catalogue envoyé"
                  : `${kpis.catalogueOpened}/${kpis.catalogueSent} ouverts`}
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 px-4 py-4 text-white shadow-xl sm:px-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(245,158,11,0.22),transparent_55%)]" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80 sm:text-[11px]">Actions aujourd’hui</p>
                <CalendarClock className="h-4 w-4 text-amber-300" />
              </div>
              <p className="mt-2 text-2xl font-bold sm:text-3xl">{kpis.actionsToday}</p>
              <p className="mt-1 text-xs text-slate-400">{kpis.actionsWithDate} planifiées</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950 px-4 py-4 text-white shadow-xl sm:px-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(244,63,94,0.22),transparent_55%)]" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-200/80 sm:text-[11px]">En retard</p>
                <AlertTriangle className="h-4 w-4 text-rose-300" />
              </div>
              <p className="mt-2 text-2xl font-bold sm:text-3xl">{kpis.overdue}</p>
              <p className="mt-1 text-xs text-slate-400">À traiter</p>
            </div>
          </div>
        </div>
      ) : null}

      {!isBtoc ? (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <PipelineCollapsibleSection
            title="Carte France"
            subtitle={`${geoPointsCount}/${filteredDeals.length} entreprises géolocalisées`}
            badge={`${geoPointsCount} pts`}
            defaultOpen={false}
          >
            <PipelineFranceMap deals={filteredDeals} contentOnly />
          </PipelineCollapsibleSection>
          <PipelineCollapsibleSection
            title="Secteurs NAF"
            subtitle={`${nafCount} fiche${nafCount > 1 ? "s" : ""} avec code NAF`}
            badge={`${nafCount}`}
            defaultOpen={false}
            className="bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950"
          >
            <PipelineNafAnalytics deals={filteredDeals} contentOnly />
          </PipelineCollapsibleSection>
        </div>
      ) : null}

      {!isBtoc ? (
        <PipelineCollapsibleSection
          title="Prochaines actions"
          subtitle="Basé sur « Date prochaine action »"
          badge={`${nextActions.length} à venir`}
          defaultOpen={false}
        >
          {nextActions.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune action planifiée sur le filtre actuel.</p>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {nextActions.map((a) => {
                const deal = deals.find((d) => d.id === a.id);
                return (
                <button
                  key={a.id}
                  type="button"
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                    a.isOverdue
                      ? "border-rose-400/30 bg-rose-950/40 hover:bg-rose-950/60"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                  title="Ouvrir la fiche prospect"
                  onClick={() => deal && openEdit(deal)}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{a.company}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-300">→ {a.nextAction}</p>
                    {a.owner ? (
                      <p className="mt-1 text-[11px] text-indigo-300">{pipelineOwnerLabel(a.owner)}</p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-semibold ${a.isOverdue ? "text-rose-300" : "text-white"}`}>
                      {a.date}
                    </p>
                    <p className="text-[11px] text-slate-400">{a.isOverdue ? "retard" : "prévu"}</p>
                  </div>
                </button>
                );
              })}
            </div>
          )}
        </PipelineCollapsibleSection>
      ) : null}

      {isBtoc ? (
        <div className="flex items-center justify-between rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <span>
            Pipeline synchronisé automatiquement : profils B2C → Inscription / Badge passé (Open Badges) /
            Paiement (catalog_access).
          </span>
          <Button variant="outline" size="sm" disabled={syncing} onClick={() => void runBtocSync()}>
            <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            Resynchroniser
          </Button>
        </div>
      ) : null}

      {showCa || propositionCa.count > 0 || caTotal > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 to-white px-5 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-600 text-white">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-sky-700">Proposition</p>
                <p className="text-2xl font-bold" style={{ color: "#0A0F1E" }}>{formatDealAmount(propositionCa.cents)}</p>
                <p className="text-xs text-gray-500">
                  {propositionCa.count} prospect{propositionCa.count > 1 ? "s" : ""} avec montant
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white px-5 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">CA réalisé</p>
                <p className="text-2xl font-bold" style={{ color: "#0A0F1E" }}>{formatDealAmount(caTotal)}</p>
                <p className="text-xs text-gray-500">Proposition signée + Réussi</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 -mx-1 px-1">
        {visibleStages.map((stage) => {
          const columnDeals = filteredDealsByStage.get(stage.slug) ?? [];
          const columnIdentified = columnDeals.reduce(
            (s, d) => s + ((d.amount_cents ?? 0) > 0 ? d.amount_cents : 0),
            0,
          );

          return (
            <div
              key={stage.slug}
              className="flex w-[min(280px,calc(100vw-2.5rem))] shrink-0 snap-start flex-col rounded-2xl border border-slate-200 bg-slate-100/80 sm:w-[280px]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dealId = e.dataTransfer.getData("dealId");
                if (dealId) void moveDeal(dealId, stage.slug);
              }}
            >
              <div className="border-b border-gray-200 bg-white px-3 py-2 rounded-t-2xl">
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{stage.label}</p>
                    <p className="text-xs text-gray-500">
                      {columnDeals.length} prospect{columnDeals.length > 1 ? "s" : ""}
                      {columnIdentified > 0 ? ` · ${formatDealAmount(columnIdentified)} identifiés` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-700"
                    onClick={() => {
                      setEditingStage(stage);
                      setStageLabelDraft(stage.label);
                    }}
                    title="Renommer l'étape"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-2 p-2 min-h-[120px]">
                {columnDeals.map((deal) => {
                  const contactName = formatDealContactName(deal);
                  const isPrescripteur = resolvePartyKind(deal) === "prescripteur";
                  return (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => {
                      if ((e.target as HTMLElement).closest("[data-no-drag]")) {
                        e.preventDefault();
                        return;
                      }
                      e.dataTransfer.setData("dealId", deal.id);
                    }}
                    className={
                      isPrescripteur
                        ? "relative cursor-grab overflow-hidden rounded-xl border border-amber-400/30 bg-gradient-to-br from-slate-950 via-amber-950 to-orange-950 p-3 text-white shadow-lg active:cursor-grabbing"
                        : "relative cursor-grab overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-3 text-white shadow-lg active:cursor-grabbing"
                    }
                  >
                    <div
                      className={
                        isPrescripteur
                          ? "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(245,158,11,0.28),transparent_60%)]"
                          : "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(99,102,241,0.22),transparent_60%)]"
                      }
                    />
                    <div className="relative">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm leading-tight">{deal.company_name}</p>
                          {!isBtoc ? (
                            <div className="mt-2 flex gap-3 text-[11px]" data-no-drag onMouseDown={(event) => event.stopPropagation()}>
                              <label className="flex items-center gap-1">
                                <input type="checkbox" checked={deal.offers_business !== false} onChange={(event) => void updateOffer(deal.id, { offers_business: event.target.checked, offers_school: deal.offers_school === true })} />
                                Business
                              </label>
                              <label className="flex items-center gap-1">
                                <input type="checkbox" checked={deal.offers_school === true} onChange={(event) => void updateOffer(deal.id, { offers_business: deal.offers_business !== false, offers_school: event.target.checked })} />
                                School
                              </label>
                            </div>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isPrescripteur ? (
                            <Badge
                              variant="outline"
                              className="border-amber-400/40 bg-amber-500/20 text-[10px] text-amber-100"
                            >
                              Prescripteur
                            </Badge>
                          ) : null}
                          {!isBtoc ? (
                            <CatalogueEmailOpenIndicator
                              sentAt={deal.catalog_email_sent_at}
                              openedAt={deal.catalog_email_opened_at}
                            />
                          ) : null}
                          {deal.phone ? (
                            <a
                              href={`tel:${deal.phone.replace(/\s/g, "")}`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-indigo-200 hover:bg-white/20 md:hidden"
                              title={`Appeler ${deal.phone}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Phone className="h-4 w-4" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                      {contactName ? (
                        <p className="text-xs text-slate-300 mt-0.5">{contactName}</p>
                      ) : null}
                      {!isBtoc && deal.contact_owner_email ? (
                        <p className="text-[10px] text-indigo-300 mt-0.5">
                          {pipelineOwnerLabel(deal.contact_owner_email)}
                        </p>
                      ) : null}
                      {!isBtoc && deal.opco_name ? (
                        <p className="text-[10px] text-violet-300 mt-0.5">OPCO {deal.opco_name}</p>
                      ) : null}
                      {deal.location ? (
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{deal.location}</p>
                      ) : null}
                      {deal.email ? (
                        <p className="text-xs text-slate-400 truncate mt-1 hidden sm:block">{deal.email}</p>
                      ) : null}
                      {deal.phone ? (
                        <p className="text-xs text-slate-400 hidden sm:block">{deal.phone}</p>
                      ) : null}
                    {!isBtoc && (deal.sector || deal.priority) ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {deal.sector ? (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${sectorBadgeClass(deal.sector)}`}
                          >
                            {deal.sector}
                          </Badge>
                        ) : null}
                        {deal.priority ? (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${priorityBadgeClass(deal.priority)}`}
                          >
                            {deal.priority}
                          </Badge>
                        ) : null}
                        {typeof deal.engagement_score === "number" ? (
                          <span className="text-[10px] text-slate-400" title="Score engagement">
                            ● {deal.engagement_score}/3
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    {!isBtoc && deal.next_action ? (
                      <p
                        className={`text-[10px] mt-1 line-clamp-2 ${
                          isNextActionOverdue(deal.next_action_date)
                            ? "text-rose-300 font-medium"
                            : "text-slate-400"
                        }`}
                      >
                        → {deal.next_action}
                        {deal.next_action_date ? ` (${deal.next_action_date.slice(0, 10)})` : ""}
                      </p>
                    ) : null}
                    {deal.source === "auto" ? (
                      <Badge variant="secondary" className="mt-1 text-[10px] bg-white/10 text-slate-200 border-0">
                        Auto
                      </Badge>
                    ) : null}
                    {deal.amount_cents > 0 ? (
                      <p className="text-xs font-semibold text-emerald-300 mt-2">
                        {formatDealAmount(deal.amount_cents)}
                      </p>
                    ) : null}
                    <div className="mt-2 flex gap-1">
                      {!isBtoc ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-slate-300 hover:text-white hover:bg-white/10"
                          title="Voir la fiche"
                          onClick={() => openEdit(deal)}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-rose-300 hover:text-rose-200 hover:bg-white/10"
                        onClick={() => void deleteDeal(deal.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    </div>
                  </div>
                );
                })}
              </div>

              <div className="p-2 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => openCreate(stage.slug)}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Ajouter
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      </>) : null}
      <PipelineDealSheet
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setMenuOpen(false);
            setTrashConfirm(false);
          }
        }}
        title={form.id ? form.company_name || "Fiche prospect" : "Nouvelle opportunité"}
        menu={form.id && !isBtoc ? (
          <div className="relative">
            <button type="button" className="rounded-full px-2 py-1 text-lg leading-none text-[#C9D2E8]" aria-label="Actions de la fiche" onClick={() => setMenuOpen((value) => !value)}>
              ⋯
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-9 z-10 w-56 rounded-xl border border-[#26304F] bg-[#111831] p-1 shadow-xl">
                {trashConfirm ? (
                  <button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#FF8A9A]" onClick={() => form.id && void deleteDeal(form.id, { confirmed: true })}>
                    Confirmer la suppression
                  </button>
                ) : (
                  <button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#FF8A9A]" onClick={() => setTrashConfirm(true)}>
                    Retirer du pipeline
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : undefined}
      >
        {!isBtoc ? (
          <PipelineDealCockpit
            form={form}
            setForm={setForm}
            commercial={commercial}
            setCommercial={setCommercial}
            visibleStages={visibleStages}
            intelligenceInput={intelligenceInput}
            editingDealMeta={editingDealMeta}
            siretLoading={siretLoading}
            onLookupSiret={() => void lookupSiret()}
            currentUserEmail={currentUserEmail}
            aiProspectSummary={aiProspectSummary}
            aiProspectSummaryAt={aiProspectSummaryAt}
            onGenerateAiSummary={form.id ? generateAiSummary : undefined}
            generatingAiSummary={generatingAiSummary}
            onQuoteTotalChange={handleQuoteTotalChange}
            onActionsChange={() => {
              setCommercial((c) => ({
                ...c,
                last_contact_date: new Date().toISOString().slice(0, 10),
              }));
            }}
            onCreateOrganisation={() => {
              const deal = form.id ? deals.find((d) => d.id === form.id) : null;
              if (!deal) {
                toast.error("Enregistrez la fiche avant de créer le compte client");
                return;
              }
              setCreateOrgDeal({
                ...deal,
                ...form,
                organization_id: form.organization_id ?? deal.organization_id,
                stage_slug: form.stage_slug || deal.stage_slug,
              } as PipelineDeal);
              setCreateOrgOpen(true);
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Étape</Label>
              <select
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                value={form.stage_slug}
                onChange={(e) => setForm({ ...form, stage_slug: e.target.value })}
              >
                {visibleStages.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Nom / libellé *</Label>
              <Input
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Prénom du contact</Label>
              <Input
                value={form.contact_first_name}
                onChange={(e) => setForm({ ...form, contact_first_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Téléphone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        )}
        <PipelineDealSheetFooter>
            <Button variant="outline" type="button" className="border-white/20 bg-transparent text-white hover:bg-white/10" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button type="button" className="bg-indigo-600 hover:bg-indigo-500" onClick={() => void saveDeal()}>Enregistrer</Button>
        </PipelineDealSheetFooter>
      </PipelineDealSheet>

      <Dialog open={!!editingStage} onOpenChange={(v) => !v && setEditingStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renommer l&apos;étape</DialogTitle>
          </DialogHeader>
          <Input value={stageLabelDraft} onChange={(e) => setStageLabelDraft(e.target.value)} />
          <DialogFooter>
            <Button onClick={() => void saveStageLabel()}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PipelineCatalogueEmailOverlay
        open={catalogueOverlayOpen}
        onOpenChange={(open) => {
          setCatalogueOverlayOpen(open);
          if (!open) {
            setSaveAfterCatalogue(false);
            setCatalogueOverlayDeal(null);
            setPendingStageSlug(null);
          }
        }}
        deal={catalogueOverlayDeal}
        currentUserEmail={currentUserEmail}
        onSent={handleCatalogueSent}
      />

      {createOrgDeal ? (
        <CreateOrganisationModal
          open={createOrgOpen}
          onOpenChange={(open) => {
            setCreateOrgOpen(open);
            if (!open) setCreateOrgDeal(null);
          }}
          deal={createOrgDeal}
          onSuccess={(organizationId) => {
            setForm((f) => ({ ...f, organization_id: organizationId }));
            setCreateOrgDeal((d) => (d ? { ...d, organization_id: organizationId } : d));
            toast.success("Compte client créé — redirection…");
            window.location.href = `/super/organisations/${organizationId}`;
          }}
        />
      ) : null}
    </div>
  );
});
