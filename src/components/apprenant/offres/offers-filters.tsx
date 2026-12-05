"use client";

import { useEffect, useState } from "react";
import type { OfferContractFilter, OfferSort } from "@/lib/offres/offer-match-display";
import { cn } from "@/lib/utils";

const FILTERS: { id: OfferContractFilter; label: string }[] = [
  { id: "toutes", label: "Toutes" },
  { id: "alternance", label: "Alternance" },
  { id: "cdi", label: "CDI" },
  { id: "cdd", label: "CDD" },
  { id: "stage", label: "Stage" },
  { id: "sauvegardees", label: "Sauvegardées" },
];

const SORTS: { id: OfferSort; label: string }[] = [
  { id: "matching", label: "Meilleur matching" },
  { id: "recentes", label: "Plus récentes" },
  { id: "proches", label: "Plus proches" },
];

export function OffersFilters({
  filter,
  query,
  sort,
  counts,
  onFilter,
  onQuery,
  onSort,
}: {
  filter: OfferContractFilter;
  query: string;
  sort: OfferSort;
  counts: Record<OfferContractFilter, number>;
  onFilter: (value: OfferContractFilter) => void;
  onQuery: (value: string) => void;
  onSort: (value: OfferSort) => void;
}) {
  const [draft, setDraft] = useState(query);
  useEffect(() => {
    setDraft(query);
  }, [query]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (draft !== query) onQuery(draft);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [draft, onQuery, query]);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => {
          if (item.id !== "toutes" && counts[item.id] === 0) return null;
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onFilter(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition",
                active
                  ? "bg-white text-[#070B18]"
                  : "border border-[#1C2443] bg-[#0B1022] text-[#8F98B8] hover:text-[#F2F4FA]",
              )}
            >
              {item.label}
              <span className={cn("text-[12px]", active ? "text-[#070B18]/60" : "text-[#8F98B8]")}>
                {counts[item.id]}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="offres-search">
          Rechercher un poste ou une ville
        </label>
        <input
          id="offres-search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Poste, ville…"
          className="h-9 w-[180px] rounded-full border border-[#1C2443] bg-[#0B1022] px-3.5 text-[13px] text-[#F2F4FA] placeholder:text-[#8F98B8] outline-none focus:border-[#6E5BFF]"
        />
        <label className="sr-only" htmlFor="offres-sort">
          Trier les offres
        </label>
        <select
          id="offres-sort"
          value={sort}
          onChange={(event) => onSort(event.target.value as OfferSort)}
          className="h-9 rounded-full border border-[#1C2443] bg-[#0B1022] px-3 text-[13px] font-semibold text-[#F2F4FA] outline-none"
        >
          {SORTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
