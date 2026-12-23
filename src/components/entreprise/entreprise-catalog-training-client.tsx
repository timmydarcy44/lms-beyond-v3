"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { EdgeTrainingDetailPage } from "@/components/edge-site/business/edge-training-detail-page";
import {
  EMPTY_FORM,
  FORMAT_OPTIONS,
  RequestModal,
  type RequestFormState,
} from "@/components/entreprise/formation-request-modal";
import type { BusinessTrainingItem } from "@/lib/enterprise/business-training-catalog";
import { filterRealEntrepriseEmployees } from "@/lib/entreprise/demo-employee-id";
import { useEntrepriseOverview } from "@/hooks/use-entreprise-overview";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

export function EntrepriseCatalogTrainingClient({
  item,
  course,
}: {
  item: BusinessTrainingItem;
  course: TrainingCoursePublic;
}) {
  const searchParams = useSearchParams();
  const autoOpen = searchParams.get("request") === "1";
  const { loading: overviewLoading, data: overview } = useEntrepriseOverview();
  const employees = useMemo(
    () => filterRealEntrepriseEmployees(overview?.employees ?? []),
    [overview?.employees],
  );

  const [open, setOpen] = useState(autoOpen);
  const [form, setForm] = useState<RequestFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [opcoName, setOpcoName] = useState<string | null>(null);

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
    const skill = (searchParams.get("skill") ?? "").trim();
    const metier = (searchParams.get("metier") ?? "").trim();
    const format = (searchParams.get("format") ?? "").trim();
    const rationale = (searchParams.get("rationale") ?? "").trim();
    const notes = [
      skill ? `Besoin Skills Gap : renforcer « ${skill} »${metier ? ` pour le métier « ${metier} »` : ""}.` : "",
      rationale,
    ]
      .filter(Boolean)
      .join("\n\n");
    if (!notes && !format) return;
    setForm((prev) => ({
      ...prev,
      preferred_format:
        format && (FORMAT_OPTIONS as readonly string[]).includes(format)
          ? format
          : prev.preferred_format,
      notes: prev.notes || notes,
    }));
  }, [searchParams]);

  const openRequest = () => {
    setOpen(true);
    setError(null);
    setSuccess(false);
  };

  const closeRequest = () => {
    setOpen(false);
    setError(null);
    setSuccess(false);
    setSubmitting(false);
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

  const submitRequest = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/entreprise/formations/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          training_id: item.id,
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
    <div className="relative min-h-screen bg-transparent text-[#050505] min-[900px]:-ml-[var(--app-sidebar-offset,280px)] min-[900px]:w-[calc(100%+var(--app-sidebar-offset,280px))]">
      <EnterpriseSidebar />
      <main className="relative min-[900px]:pl-[var(--app-sidebar-offset,280px)]">
        <EdgeTrainingDetailPage
          course={course}
          backHref="/dashboard/entreprise/formations/demander"
          backLabel="Catalogue Byound"
          otherFormationsHref="/dashboard/entreprise/formations/demander"
          hideDiagnosticCta
          requestCta={{
            label: "Demander cette formation",
            onClick: openRequest,
          }}
        />
      </main>
      {open ? (
        <RequestModal
          item={item}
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
