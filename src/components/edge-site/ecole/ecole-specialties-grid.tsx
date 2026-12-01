"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  SCHOOL_SPECIALTIES,
  SCHOOL_UNIVERSE_FILTERS,
  schoolSpecialtiesByUniverse,
  type SchoolSpecialty,
  type SchoolUniverse,
} from "@/lib/ecole/school-specialties";

export function EcoleSpecialtiesGrid({
  routes,
  specialties = SCHOOL_SPECIALTIES,
}: {
  routes: EdgeMarketingRoutes;
  specialties?: SchoolSpecialty[];
}) {
  const [universe, setUniverse] = useState<"tous" | SchoolUniverse>("tous");
  const [expanded, setExpanded] = useState(false);
  const filtered = useMemo(
    () => schoolSpecialtiesByUniverse(universe, specialties),
    [specialties, universe],
  );
  const visible = expanded || universe !== "tous" ? filtered : filtered.slice(0, 4);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer par univers">
        {SCHOOL_UNIVERSE_FILTERS.map((filter) => {
          const selected = universe === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`min-h-11 rounded-full border px-4 text-sm ${
                selected
                  ? "border-[#070C1C] bg-[#070C1C] text-white"
                  : "border-black/10 bg-white text-[#070C1C]/70 hover:text-[#070C1C]"
              }`}
              onClick={() => setUniverse(filter.id)}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((item) => (
          <article
            key={item.id}
            className="flex min-h-[280px] flex-col overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_8px_30px_rgba(7,12,28,0.06)]"
          >
            <div className="relative h-28 overflow-hidden" style={{ background: item.gradient }}>
              {item.posterUrl ? (
                <Image src={item.posterUrl} alt="" fill sizes="320px" className="object-cover" />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#070C1C]/45">
                {item.levelLabel} · {item.titleCode}
              </p>
              <h3 className="mt-2 text-xl font-semibold text-[#070C1C]">{item.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#070C1C]/65">{item.accroche}</p>
              <Link
                href={routes[item.hrefKey]}
                className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[#6E5BFF]"
              >
                Voir le cursus →
              </Link>
            </div>
          </article>
        ))}
      </div>

      {universe === "tous" && !expanded && specialties.length > 4 ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            className="min-h-11 rounded-full border border-black/15 px-5 text-sm font-semibold text-[#070C1C]"
            onClick={() => setExpanded(true)}
          >
            Voir les {specialties.length} spécialités
          </button>
        </div>
      ) : null}
    </div>
  );
}
