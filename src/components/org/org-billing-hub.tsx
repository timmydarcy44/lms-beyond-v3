"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BillingSummaryCard } from "@/components/org/billing/billing-summary-card";
import { DocumentsTimeline } from "@/components/org/billing/documents-timeline";
import { TrainingDocCard } from "@/components/org/billing/training-doc-card";
import { ViewToggle } from "@/components/org/billing/view-toggle";
import type { OrgBillingHub } from "@/lib/entreprise/list-org-billing-hub";
import type { TrainingUrgency } from "@/lib/entreprise/org-billing-model";

const FILTERS: Array<{ id: "all" | "a_signer" | "en_cours" | "terminee"; label: string }> = [
  { id: "all", label: "Toutes" },
  { id: "a_signer", label: "À signer" },
  { id: "en_cours", label: "En cours" },
  { id: "terminee", label: "Terminées" },
];

const URGENCY_LABEL: Record<TrainingUrgency, string> = {
  a_signer: "À signer",
  a_regler: "Factures à régler",
  en_cours: "Conventions signées",
  terminee: "Terminées",
};

function matchesFilter(urgency: TrainingUrgency, filter: string) {
  if (filter === "all") return true;
  if (filter === "a_signer") return urgency === "a_signer";
  if (filter === "terminee") return urgency === "terminee";
  return urgency === "a_regler" || urgency === "en_cours";
}

export function OrgBillingHub() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const view = search.get("view") === "documents" ? "documents" : "formation";
  const filter = FILTERS.some((item) => item.id === search.get("filter"))
    ? (search.get("filter") as (typeof FILTERS)[number]["id"])
    : "all";
  const q = search.get("q") ?? "";

  const [hub, setHub] = useState<OrgBillingHub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/dashboard/entreprise/documents");
      const json = (await res.json().catch(() => ({}))) as OrgBillingHub & { error?: string };
      if (cancelled) return;
      if (!res.ok) {
        setError(json.error || "Impossible de charger les documents.");
        return;
      }
      setHub(json);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function setParams(next: { view?: string; filter?: string; q?: string }) {
    const params = new URLSearchParams(search.toString());
    const viewValue = next.view ?? view;
    const filterValue = next.filter ?? filter;
    const qValue = next.q ?? q;
    if (viewValue === "formation") params.delete("view");
    else params.set("view", viewValue);
    if (filterValue === "all") params.delete("filter");
    else params.set("filter", filterValue);
    if (!qValue.trim()) params.delete("q");
    else params.set("q", qValue);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const groups = useMemo(() => {
    if (!hub) return [];
    const needle = q.trim().toLowerCase();
    return hub.groups.filter((group) => {
      if (!matchesFilter(group.urgency, filter)) return false;
      if (needle && !group.title.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [hub, filter, q]);

  const counts = useMemo(() => {
    const all = hub?.groups ?? [];
    return {
      all: all.length,
      a_signer: all.filter((g) => g.urgency === "a_signer").length,
      en_cours: all.filter((g) => g.urgency === "a_regler" || g.urgency === "en_cours").length,
      terminee: all.filter((g) => g.urgency === "terminee").length,
    };
  }, [hub]);

  if (error) return <p className="text-sm font-semibold text-[#B42318]">{error}</p>;
  if (!hub) return <BillingSkeleton />;

  const sections: TrainingUrgency[] = ["a_signer", "a_regler", "en_cours", "terminee"];

  return (
    <div className="space-y-6">
      <BillingSummaryCard hub={hub} onBillingInfo={() => setInfoOpen(true)} />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <ViewToggle value={view} onChange={(next) => setParams({ view: next })} />
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setParams({ filter: item.id })}
              className="rounded-full px-3 py-1.5 text-sm font-semibold"
              style={{
                background: filter === item.id ? "#0E1230" : "#fff",
                color: filter === item.id ? "#fff" : "#5B6380",
              }}
            >
              {item.label} {counts[item.id]}
            </button>
          ))}
          <label className="sr-only" htmlFor="billing-search">
            Rechercher une formation
          </label>
          <input
            id="billing-search"
            value={q}
            onChange={(event) => setParams({ q: event.target.value })}
            placeholder="Rechercher une formation"
            className="h-10 min-w-[180px] flex-1 rounded-full bg-white px-4 text-sm text-[#0E1230] outline-none placeholder:text-[#5B6380] sm:max-w-[260px]"
          />
        </div>
      </div>

      {hub.documentCount === 0 ? (
        <div className="rounded-[26px] bg-white px-6 py-16 text-center text-sm text-[#5B6380]">
          Aucun document pour le moment. Vos devis apparaîtront ici dès qu’une proposition sera acceptée.
        </div>
      ) : view === "documents" ? (
        <DocumentsTimeline items={hub.timeline} />
      ) : (
        <div className="space-y-8">
          {sections.map((urgency) => {
            const list = groups.filter((group) => group.urgency === urgency);
            if (!list.length) return null;
            const open = expanded[urgency] || list.length <= 2;
            const visible = open ? list : list.slice(0, 2);
            return (
              <section key={urgency}>
                <h2 className="mb-3 text-[18px] font-extrabold text-[#0E1230]">
                  {URGENCY_LABEL[urgency]}{" "}
                  <span className="font-semibold text-[#5B6380]">
                    {list.length} {urgency === "a_signer" ? "devis en attente" : list.length > 1 ? "formations" : "formation"}
                  </span>
                </h2>
                <div className="space-y-3">
                  {visible.map((group) => (
                    <TrainingDocCard key={group.id} group={group} />
                  ))}
                </div>
                {list.length > 2 ? (
                  <button
                    type="button"
                    className="mt-3 w-full text-center text-sm font-semibold text-[#6E5BFF]"
                    onClick={() => setExpanded((prev) => ({ ...prev, [urgency]: !prev[urgency] }))}
                  >
                    {open ? "Réduire" : `Voir les ${list.length - 2} autres ⌄`}
                  </button>
                ) : null}
              </section>
            );
          })}
        </div>
      )}

      {infoOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0E1230]/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-[26px] bg-white p-6 text-[#0E1230]">
            <h2 className="text-lg font-extrabold">Infos de facturation</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div>
                <dt className="text-[#5B6380]">Raison sociale</dt>
                <dd className="font-semibold">{hub.billingInfo.name}</dd>
              </div>
              <div>
                <dt className="text-[#5B6380]">SIRET</dt>
                <dd className="font-semibold">{hub.billingInfo.siret || "—"}</dd>
              </div>
              <div>
                <dt className="text-[#5B6380]">Adresse</dt>
                <dd className="font-semibold">
                  {[hub.billingInfo.addressLine, hub.billingInfo.addressZip, hub.billingInfo.addressCity]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              className="mt-6 rounded-full bg-[#0E1230] px-4 py-2 text-sm font-semibold text-white"
              onClick={() => setInfoOpen(false)}
            >
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BillingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Chargement des documents">
      <div className="h-[280px] animate-pulse rounded-[26px] bg-[#E8E9F0]" />
      <div className="h-[160px] animate-pulse rounded-[26px] bg-white" />
      <div className="h-[160px] animate-pulse rounded-[26px] bg-white" />
      <div className="h-[160px] animate-pulse rounded-[26px] bg-white" />
    </div>
  );
}
