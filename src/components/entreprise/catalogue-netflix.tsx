"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  BUSINESS_TRAINING_CATEGORIES,
  BUSINESS_TRAINING_ITEMS,
  type BusinessTrainingItem,
} from "@/lib/enterprise/business-training-catalog";
import { businessCatalogCoverMap } from "@/lib/entreprise/match-business-catalog-cover";
import { cn } from "@/lib/utils";

const CATEGORY_GRADIENTS: Record<string, string> = {
  Management: "from-[#2a1248] via-[#6d28d9] to-[#c4b5fd]",
  IA: "from-[#020617] via-[#0e7490] to-[#67e8f9]",
  Communication: "from-[#1e1b4b] via-[#4338ca] to-[#f9a8d4]",
  "Soft Skills": "from-[#3b0764] via-[#7c3aed] to-[#fde68a]",
  RH: "from-[#134e4a] via-[#0d9488] to-[#99f6e4]",
  Commerce: "from-[#7c2d12] via-[#ea580c] to-[#fdba74]",
  Projet: "from-[#1e3a8a] via-[#2563eb] to-[#93c5fd]",
  Pédagogie: "from-[#365314] via-[#65a30d] to-[#d9f99d]",
  Leadership: "from-[#4c0519] via-[#be123c] to-[#fda4af]",
};

function posterClass(category: string) {
  return CATEGORY_GRADIENTS[category] ?? "from-[#1e1b4b] via-[#6d28d9] to-[#a78bfa]";
}

function initials(title: string) {
  const words = title.split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function NetflixPosterCard({
  item,
  featured = false,
  coverUrl,
  onRequest,
}: {
  item: BusinessTrainingItem;
  featured?: boolean;
  coverUrl?: string | null;
  onRequest: (item: BusinessTrainingItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onRequest(item)}
      className={cn(
        "group relative shrink-0 snap-start overflow-hidden rounded-md text-left shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition duration-300 hover:z-10 hover:scale-[1.06] hover:shadow-[0_18px_40px_rgba(0,0,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
        featured ? "aspect-[16/9] w-[min(92vw,560px)]" : "aspect-[2/3] w-[148px] sm:w-[168px]",
      )}
    >
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className={cn("absolute inset-0 bg-gradient-to-br", posterClass(item.category))} />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.18),transparent_42%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
      <span className="absolute left-3 top-3 rounded bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80">
        {item.category}
      </span>
      {!featured ? (
        <span className="pointer-events-none absolute right-3 top-10 text-4xl font-black tracking-tight text-white/15">
          {initials(item.title)}
        </span>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
        <p className={cn("font-extrabold leading-tight text-white", featured ? "text-2xl" : "text-sm")}>
          {item.title}
        </p>
        <p className="mt-1 line-clamp-1 text-[11px] text-white/70">
          {item.duration} · {item.level}
        </p>
        <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-[11px] font-bold text-black opacity-0 transition group-hover:opacity-100">
          Demander
        </span>
      </div>
    </button>
  );
}

function Rail({
  title,
  items,
  covers,
  onRequest,
}: {
  title: string;
  items: BusinessTrainingItem[];
  covers: Record<string, string>;
  onRequest: (item: BusinessTrainingItem) => void;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  if (items.length === 0) return null;

  const scrollByAmount = (direction: "left" | "right") => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -el.clientWidth * 0.85 : el.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section className="relative">
      <h2 className="mb-3 px-1 text-lg font-extrabold tracking-tight text-white">{title}</h2>
      <div className="group/rail relative">
        <button
          type="button"
          aria-label={`Défiler ${title} vers la gauche`}
          className="absolute left-0 top-1/2 z-20 hidden h-full w-10 -translate-y-1/2 items-center justify-center bg-gradient-to-r from-[#0b0a12] to-transparent text-white opacity-0 transition group-hover/rail:opacity-100 md:flex"
          onClick={() => scrollByAmount("left")}
        >
          <ChevronLeft className="h-8 w-8" />
        </button>
        <button
          type="button"
          aria-label={`Défiler ${title} vers la droite`}
          className="absolute right-0 top-1/2 z-20 hidden h-full w-10 -translate-y-1/2 items-center justify-center bg-gradient-to-l from-[#0b0a12] to-transparent text-white opacity-0 transition group-hover/rail:opacity-100 md:flex"
          onClick={() => scrollByAmount("right")}
        >
          <ChevronRight className="h-8 w-8" />
        </button>
        <div
          ref={listRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 pr-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <NetflixPosterCard
              key={item.id}
              item={item}
              coverUrl={covers[item.id]}
              onRequest={onRequest}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function CatalogueNetflix({
  category,
  onCategory,
  onRequest,
}: {
  category: string;
  onCategory: (category: string) => void;
  onRequest: (item: BusinessTrainingItem) => void;
}) {
  const [covers, setCovers] = useState<Record<string, string>>(() =>
    businessCatalogCoverMap(BUSINESS_TRAINING_ITEMS),
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/dashboard/entreprise/formations/catalog-covers");
        const json = (await res.json().catch(() => ({}))) as { covers?: Record<string, string> };
        if (!cancelled && json.covers && Object.keys(json.covers).length > 0) {
          setCovers((prev) => ({ ...prev, ...json.covers }));
        }
      } catch {
        /* gradient fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of BUSINESS_TRAINING_ITEMS) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    if (category === "Tous") return BUSINESS_TRAINING_ITEMS;
    return BUSINESS_TRAINING_ITEMS.filter((item) => item.category === category);
  }, [category]);

  const featured = useMemo(() => {
    return [...filtered].sort((a, b) => b.companiesCount - a.companiesCount)[0] ?? null;
  }, [filtered]);

  const popular = useMemo(
    () => [...BUSINESS_TRAINING_ITEMS].sort((a, b) => b.companiesCount - a.companiesCount).slice(0, 12),
    [],
  );

  const rails = useMemo(() => {
    const cats =
      category === "Tous"
        ? BUSINESS_TRAINING_CATEGORIES.filter((c) => c !== "Tous")
        : [category];
    return cats
      .map((cat) => ({
        title: cat,
        items: BUSINESS_TRAINING_ITEMS.filter((item) => item.category === cat),
      }))
      .filter((rail) => rail.items.length > 0);
  }, [category]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {BUSINESS_TRAINING_CATEGORIES.map((cat) => {
          const count = cat === "Tous" ? BUSINESS_TRAINING_ITEMS.length : (counts.get(cat) ?? 0);
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategory(cat)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                active
                  ? "border-white bg-white text-black"
                  : "border-white/15 bg-white/5 text-white/75 hover:border-white/40 hover:text-white",
              )}
            >
              {cat}
              <span className="ml-1.5 opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {featured ? (
        <div className="relative overflow-hidden rounded-2xl border border-white/10">
          {covers[featured.id] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={covers[featured.id]} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className={cn("absolute inset-0 bg-gradient-to-br", posterClass(featured.category))} />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
          <div className="relative grid gap-6 px-6 py-10 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">
                {featured.category}
              </p>
              <h2 className="mt-3 max-w-2xl text-3xl font-black tracking-tight text-white sm:text-5xl">
                {featured.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">{featured.subtitle}</p>
              <p className="mt-2 text-xs text-white/50">
                {featured.duration} · {featured.level} · {featured.format}
              </p>
              <button
                type="button"
                onClick={() => onRequest(featured)}
                className="mt-6 inline-flex rounded-md bg-white px-5 py-2.5 text-sm font-bold text-black hover:bg-white/90"
              >
                Demander cette formation
              </button>
            </div>
            <div className="hidden justify-end lg:flex">
              <NetflixPosterCard
                item={featured}
                featured
                coverUrl={covers[featured.id]}
                onRequest={onRequest}
              />
            </div>
          </div>
        </div>
      ) : null}

      {category === "Tous" ? (
        <Rail title="Les plus demandées" items={popular} covers={covers} onRequest={onRequest} />
      ) : null}

      {rails.map((rail) => (
        <Rail key={rail.title} title={rail.title} items={rail.items} covers={covers} onRequest={onRequest} />
      ))}
    </div>
  );
}
