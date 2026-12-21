"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NextTierBanner } from "@/components/apprenant/offres/next-tier-banner";
import { OfferRow } from "@/components/apprenant/offres/offer-row";
import { OffersFilters } from "@/components/apprenant/offres/offers-filters";
import {
  contractBucket,
  MATCH_AMBER,
  MATCH_GREEN,
  MATCH_VIOLET,
  type LearnerOfferDto,
  type NextTierDto,
  type OfferContractFilter,
  type OfferSort,
} from "@/lib/offres/offer-match-display";
import { APPRENANT_PAGE_SHELL } from "@/lib/apprenant/connect-nav";

const PAGE_SIZE = 10;

function parseFilter(raw: string | null): OfferContractFilter {
  if (raw === "alternance" || raw === "cdi" || raw === "cdd" || raw === "stage" || raw === "sauvegardees") {
    return raw;
  }
  return "toutes";
}

function parseSort(raw: string | null): OfferSort {
  if (raw === "recentes" || raw === "proches") return raw;
  return "matching";
}

export function OffersList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = parseFilter(searchParams.get("filtre"));
  const query = searchParams.get("q") ?? "";
  const sort = parseSort(searchParams.get("tri"));

  const [offers, setOffers] = useState<LearnerOfferDto[]>([]);
  const [nextTier, setNextTier] = useState<NextTierDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openSlug, setOpenSlug] = useState<string | null | undefined>(undefined);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const replaceParams = useCallback(
    (patch: { filtre?: OfferContractFilter; q?: string; tri?: OfferSort }) => {
      const next = new URLSearchParams(searchParams.toString());
      const nextFilter = patch.filtre ?? filter;
      const nextQuery = patch.q ?? query;
      const nextSort = patch.tri ?? sort;
      if (nextFilter === "toutes") next.delete("filtre");
      else next.set("filtre", nextFilter);
      if (!nextQuery.trim()) next.delete("q");
      else next.set("q", nextQuery);
      if (nextSort === "matching") next.delete("tri");
      else next.set("tri", nextSort);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filter, pathname, query, router, searchParams, sort],
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/dashboard/apprenant/offres", { credentials: "include" })
      .then(async (res) => {
        const json = (await res.json()) as {
          offers?: LearnerOfferDto[];
          nextTier?: NextTierDto | null;
          error?: string;
        };
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        if (cancelled) return;
        setOffers(json.offers ?? []);
        setNextTier(json.nextTier ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Erreur");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const base: Record<OfferContractFilter, number> = {
      toutes: offers.length,
      alternance: 0,
      cdi: 0,
      cdd: 0,
      stage: 0,
      sauvegardees: 0,
    };
    for (const offer of offers) {
      const bucket = contractBucket(offer.contractType);
      if (bucket) base[bucket] += 1;
      if (offer.saved) base.sauvegardees += 1;
    }
    return base;
  }, [offers]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = offers.filter((offer) => {
      if (filter === "sauvegardees" && !offer.saved) return false;
      if (filter !== "toutes" && filter !== "sauvegardees" && contractBucket(offer.contractType) !== filter) {
        return false;
      }
      if (!needle) return true;
      const haystack = `${offer.title} ${offer.city} ${offer.companyLabel} ${offer.cursus} ${offer.contractType}`.toLowerCase();
      return haystack.includes(needle);
    });
    return [...list].sort((a, b) => {
      if (sort === "recentes") return b.publishedAt.localeCompare(a.publishedAt);
      if (sort === "proches") {
        if (a.same_city !== b.same_city) return a.same_city ? -1 : 1;
        return b.match - a.match;
      }
      return b.match - a.match || b.publishedAt.localeCompare(a.publishedAt);
    });
  }, [filter, offers, query, sort]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [filter, query, sort]);

  useEffect(() => {
    setOpenSlug((current) => {
      if (!filtered.length) return null;
      if (current && filtered.some((offer) => offer.slug === current)) return current;
      if (current === null) return null;
      return filtered[0].slug;
    });
  }, [filtered]);

  const shown = filtered.slice(0, visible);
  const remaining = Math.max(0, filtered.length - shown.length);

  const saveOffer = async (slug: string, saved: boolean) => {
    setOffers((current) => current.map((offer) => (offer.slug === slug ? { ...offer, saved } : offer)));
    const res = await fetch("/api/dashboard/apprenant/offres/save", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, saved }),
    });
    if (!res.ok) {
      setOffers((current) => current.map((offer) => (offer.slug === slug ? { ...offer, saved: !saved } : offer)));
    }
  };

  return (
    <div className={APPRENANT_PAGE_SHELL}>
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8F98B8]">Mon avenir</p>
          <h1 className="mt-1 text-[36px] font-extrabold leading-none tracking-tight text-[#F2F4FA]">
            Offres pour vous
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] text-[#8F98B8]">
            {loading
              ? "Chargement des offres classées selon vos compétences prouvées, votre ville et votre cursus."
              : `${offers.length} offre${offers.length > 1 ? "s" : ""}, classées selon vos compétences prouvées, votre ville et votre cursus.`}
          </p>
        </div>
        <p className="shrink-0 pt-1 text-[12px] text-[#8F98B8]">
          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: MATCH_GREEN }} />
          70 % et +
          <span className="mx-2">·</span>
          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: MATCH_VIOLET }} />
          40 à 69 %
          <span className="mx-2">·</span>
          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: MATCH_AMBER }} />
          moins de 40 %
        </p>
      </section>

      <NextTierBanner tier={nextTier} />

      <OffersFilters
        filter={filter}
        query={query}
        sort={sort}
        counts={counts}
        onFilter={(value) => replaceParams({ filtre: value })}
        onQuery={(value) => replaceParams({ q: value })}
        onSort={(value) => replaceParams({ tri: value })}
      />

      {error ? <p className="text-sm text-[#FF8A9B]">{error}</p> : null}

      {loading ? (
        <div className="overflow-hidden rounded-[20px] border border-[#1C2443] bg-[#0F1428]">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`sk-${index}`}
              className="h-[72px] animate-pulse border-b border-[#1C2443] last:border-b-0 bg-[#0B1022]/40"
            />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-[20px] border border-[#1C2443] bg-[#0F1428] px-6 py-12 text-center">
          <p className="text-[16px] font-semibold text-[#F2F4FA]">Pas encore d’offre pour vous.</p>
          <p className="mt-1 text-[14px] text-[#8F98B8]">
            Prouvez vos compétences pour améliorer vos matchings.
          </p>
          <Link
            href="/dashboard/apprenant/skills"
            className="mt-5 inline-flex rounded-full bg-[#6E5BFF] px-4 py-2.5 text-[13px] font-bold text-white"
          >
            Mes compétences
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] border border-[#1C2443] bg-[#0F1428] px-6 py-10 text-center text-[14px] text-[#8F98B8]">
          Aucune offre ne correspond à vos filtres.
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-[#1C2443] bg-[#0F1428]">
          {shown.map((offer, index) => (
            <div key={offer.slug} className={index === 0 ? "" : "border-t border-[#1C2443]"}>
              <OfferRow
                offer={offer}
                open={openSlug === offer.slug}
                onToggle={() => setOpenSlug((current) => (current === offer.slug ? null : offer.slug))}
                onSave={(saved) => void saveOffer(offer.slug, saved)}
              />
            </div>
          ))}
          {remaining > 0 ? (
            <button
              type="button"
              onClick={() => setVisible((count) => count + PAGE_SIZE)}
              className="flex w-full items-center justify-center border-t border-[#1C2443] py-3 text-[13px] font-semibold text-[#6E5BFF]"
            >
              Voir {remaining} autre{remaining > 1 ? "s" : ""} offre{remaining > 1 ? "s" : ""} ⌄
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
