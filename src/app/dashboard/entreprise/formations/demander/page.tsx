"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AvecByoundTabs } from "@/components/entreprise/avec-byound-tabs";
import { CatalogueNetflix } from "@/components/entreprise/catalogue-netflix";
import {
  EMPTY_FORM,
  FORMAT_OPTIONS,
  RequestModal,
  SURMESURE_ID,
  matchTrainingFromIntent,
  type RequestFormState,
} from "@/components/entreprise/formation-request-modal";
import {
  BUSINESS_TRAINING_CATEGORIES,
  BUSINESS_TRAINING_ITEMS,
  type BusinessTrainingItem,
} from "@/lib/enterprise/business-training-catalog";
import { entrepriseCatalogDetailPath } from "@/lib/entreprise/catalog-detail-path";
import { filterRealEntrepriseEmployees } from "@/lib/entreprise/demo-employee-id";
import { useEntrepriseOverview } from "@/hooks/use-entreprise-overview";


function buildSurmesureItem(title: string): BusinessTrainingItem {
  return {
    id: SURMESURE_ID,
    category: "Sur-mesure",
    title: title.trim() || "Formation Sur-mesure",
    subtitle: "Parcours construit à la demande",
    duration: "À définir",
    level: "Sur-mesure",
    format: "Présentiel · Distanciel · Blended",
    expert: "Équipe pédagogique Byound",
    companiesCount: 0,
    participants: "Selon le brief",
    startingPrice: "Sur devis",
  };
}

export default function EntrepriseFormationRequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const skillParam = (searchParams.get("skill") ?? "").trim();
  const metierParam = (searchParams.get("metier") ?? "").trim();
  const formatParam = (searchParams.get("format") ?? "").trim();
  const titleParam = (searchParams.get("title") ?? "").trim();
  const trainingParam = (searchParams.get("training") ?? "").trim();
  const rationaleParam = (searchParams.get("rationale") ?? "").trim();
  const surmesureParam = searchParams.get("surmesure") === "1";
  const fromSignup = searchParams.get("from") === "signup";

  useEffect(() => {
    if (!surmesureParam) return;
    const qs = new URLSearchParams();
    if (titleParam) qs.set("title", titleParam);
    else if (skillParam) qs.set("title", skillParam);
    const query = qs.toString();
    router.replace(`/dashboard/entreprise/formations/demander-surmesure${query ? `?${query}` : ""}`);
  }, [surmesureParam, titleParam, skillParam, router]);
  const { loading: overviewLoading, data: overview } = useEntrepriseOverview();

  const [category, setCategory] = useState<string>("Tous");
  const [selected, setSelected] = useState<BusinessTrainingItem | null>(null);
  const [form, setForm] = useState<RequestFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [opcoName, setOpcoName] = useState<string | null>(null);
  const [intentBanner, setIntentBanner] = useState<string | null>(null);

  const employees = useMemo(
    () => filterRealEntrepriseEmployees(overview?.employees ?? []),
    [overview?.employees],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/dashboard/entreprise/account");
        if (!res.ok) return;
        const json = (await res.json()) as { opco_name?: string | null };
        if (!cancelled) setOpcoName(String(json.opco_name ?? "").trim() || null);
      } catch {
        /* optionnel */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!skillParam && !formatParam && !titleParam && !trainingParam && !surmesureParam) return;

    const gapNotes = [
      skillParam
        ? `Besoin Skills Gap : renforcer « ${skillParam} »${metierParam ? ` pour le métier « ${metierParam} »` : ""}.`
        : "",
      rationaleParam || "",
      surmesureParam
        ? "Demande Sur-mesure : créer une formation adaptée (hors catalogue public)."
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    if (surmesureParam || (titleParam && !trainingParam)) {
      const item = buildSurmesureItem(titleParam || skillParam || "Formation Sur-mesure");
      setSelected(item);
      setIntentBanner(
        `Formation recommandée hors catalogue : « ${item.title} ». Byound créera le parcours Sur-mesure à partir de cette demande.`,
      );
    } else if (trainingParam) {
      const byId = BUSINESS_TRAINING_ITEMS.find((item) => item.id === trainingParam);
      if (byId) {
        router.replace(
          entrepriseCatalogDetailPath(byId.id, {
            request: "1",
            skill: skillParam,
            metier: metierParam,
            format: formatParam,
            rationale: rationaleParam,
          }),
        );
        return;
      }
    } else if (skillParam) {
      const softCat = BUSINESS_TRAINING_CATEGORIES.find((c) => c === "Soft Skills");
      if (softCat) setCategory(softCat);
      const needle = skillParam.toLowerCase();
      const match = BUSINESS_TRAINING_ITEMS.find(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.subtitle.toLowerCase().includes(needle) ||
          item.category.toLowerCase().includes(needle),
      );
      if (match) {
        router.replace(
          entrepriseCatalogDetailPath(match.id, {
            request: "1",
            skill: skillParam,
            metier: metierParam,
            format: formatParam,
            rationale: rationaleParam,
          }),
        );
        return;
      }
    }

    setForm((prev) => ({
      ...prev,
      preferred_format:
        formatParam && (FORMAT_OPTIONS as readonly string[]).includes(formatParam)
          ? formatParam
          : prev.preferred_format,
      notes: prev.notes || gapNotes || prev.notes,
    }));
  }, [
    skillParam,
    metierParam,
    formatParam,
    titleParam,
    trainingParam,
    rationaleParam,
    surmesureParam,
  ]);

  useEffect(() => {
    const prenom = String(overview?.viewer?.prenom ?? "").trim();
    const nom = String(overview?.viewer?.nom ?? "").trim();
    const name = [prenom, nom].filter(Boolean).join(" ");
    const email = String(overview?.viewer?.email ?? "").trim();
    if (!name && !email) return;
    setForm((prev) => ({
      ...prev,
      contact_name: prev.contact_name || name,
      contact_email: prev.contact_email || email,
    }));
  }, [overview?.viewer?.prenom, overview?.viewer?.nom, overview?.viewer?.email]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { readFormationIntent, clearFormationIntent } = await import(
          "@/lib/entreprise/formation-intent"
        );
        const intent = readFormationIntent();
        if (!intent?.courseId || cancelled) return;

        const matched = matchTrainingFromIntent(intent.courseId, intent.courseTitle);
        const noteBits = [
          intent.courseTitle && !matched ? `Formation demandée (site) : ${intent.courseTitle}` : "",
          intent.notes ?? "",
        ].filter(Boolean);

        setForm((prev) => ({
          ...prev,
          contact_name: prev.contact_name || intent.contactName || "",
          contact_email: prev.contact_email || intent.contactEmail || "",
          contact_phone: prev.contact_phone || intent.contactPhone || "",
          participants: prev.participants || intent.participants || "",
          preferred_period: prev.preferred_period || intent.preferredPeriod || "",
          preferred_location: prev.preferred_location || intent.preferredLocation || prev.preferred_location,
          funding_type: intent.fundingType === "opco" ? "opco" : prev.funding_type,
          notes: prev.notes || noteBits.join("\n"),
        }));

        if (matched) {
          clearFormationIntent();
          router.replace(entrepriseCatalogDetailPath(matched.id, { request: "1" }));
          return;
        } else if (intent.courseTitle) {
          setIntentBanner(
            `Reprise de votre demande « ${intent.courseTitle} » — choisissez la formation la plus proche dans le catalogue.`,
          );
        }

        if (fromSignup || matched) clearFormationIntent();
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fromSignup]);

  const closeRequest = () => {
    setSelected(null);
    setError(null);
    setSuccess(false);
    setSubmitting(false);
    setForm((prev) => ({ ...prev, participant_ids: [], participants: prev.participants }));
  };

  const toggleParticipant = (employeeId: string) => {
    setForm((prev) => {
      const has = prev.participant_ids.includes(employeeId);
      return {
        ...prev,
        participant_ids: has
          ? prev.participant_ids.filter((id) => id !== employeeId)
          : [...prev.participant_ids, employeeId],
      };
    });
  };

  const submitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      const isSurmesure = selected.id === SURMESURE_ID;
      const res = await fetch("/api/dashboard/entreprise/formations/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          training_id: selected.id,
          ...(isSurmesure
            ? {
                surmesure: true,
                custom_title: selected.title,
              }
            : {}),
          ...form,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(String(data.error ?? "Envoi impossible."));
        return;
      }
      setSuccess(true);
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden text-white min-[900px]:-ml-[var(--app-sidebar-offset,280px)] min-[900px]:w-[calc(100%+var(--app-sidebar-offset,280px))]">
      <div className="pointer-events-none absolute inset-0 bg-[#070b1a]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_70%_at_18%_-10%,rgba(70,110,210,0.42),transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_90%_10%,rgba(40,70,160,0.28),transparent_50%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,12,28,0.15)_0%,rgba(4,8,20,0.72)_100%)]" />
      <EnterpriseSidebar />
      <main className="relative flex-1 py-8 pl-4 pr-4 sm:pr-6 min-[900px]:pl-[calc(var(--app-sidebar-offset,280px)+16px)] lg:pr-10 lg:pt-10">
        <header className="mb-2 max-w-none">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
            Avec Byound
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            Demander une formation du catalogue Byound
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/60">
            Parcourez le catalogue comme une bibliothèque de programmes. Une demande part à
            Byound : le suivi s’affiche ensuite dans l’onglet dédié.
          </p>
          {intentBanner ? (
            <p className="mt-4 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/85">
              {intentBanner}
            </p>
          ) : null}
        </header>

        <section className="w-full">
          <AvecByoundTabs />
          <CatalogueNetflix category={category} onCategory={setCategory} />
        </section>
      </main>

      {selected ? (
        <RequestModal
          item={selected}
          form={form}
          employees={employees}
          employeesLoading={overviewLoading && !overview}
          opcoName={opcoName}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onToggleParticipant={toggleParticipant}
          onClose={closeRequest}
          onSubmit={submitRequest}
          submitting={submitting}
          error={error}
          success={success}
        />
      ) : null}
    </div>
  );
}
