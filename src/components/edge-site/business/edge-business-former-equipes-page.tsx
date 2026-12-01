"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Award, Clock, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEdgePremiumConfig } from "@/components/edge-site/premium/edge-premium-config-context";
import { EdgePremiumButton } from "@/components/edge-site/premium/edge-premium-button";
import { edgeMarketingHref } from "@/lib/edge-site/edge-marketing-path";
import { FORMATION_SCENE_PHOTOS } from "@/lib/edge-site/training-formation-card";
import {
  filterParticulierCatalog,
  formatPriceLabel,
  isCpfEligible,
  sortIntensifBySession,
} from "@/lib/particuliers/catalog-format";
import {
  filterTrainingCourses,
  FORMATION_FILTER_CHIPS,
  formationDetailPath,
} from "@/lib/training-courses/filters";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

const SEARCH_SUGGESTIONS = ["Management", "IA", "Soft skills", "Communication", "RH", "Leadership"];

type Audience = "business" | "life";

type Props = {
  initialCourses: TrainingCoursePublic[];
  audience?: Audience;
  initialQuery?: string;
  initialFormat?: string;
  initialTheme?: string;
  initialFinancement?: string;
};

function nextDatesLabel(course: TrainingCoursePublic) {
  const next = course.sessions?.map((session) => session.date).find(Boolean);
  return next ? `Prochaines dates : ${next}` : null;
}

function FormationCard({ course, audience }: { course: TrainingCoursePublic; audience: Audience }) {
  const href = edgeMarketingHref(formationDetailPath(course.slug));
  const photoUrl =
    course.cover_url ??
    FORMATION_SCENE_PHOTOS[course.slug.length % FORMATION_SCENE_PHOTOS.length];
  const formatsLabel = (course.formats ?? []).join(" · ") || "Présentiel · Distanciel";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-[#050505]/8 bg-white shadow-[0_2px_16px_rgba(5,5,5,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(99,91,255,0.12)]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={photoUrl}
          alt=""
          fill
          className="object-cover transition duration-500 group-hover:scale-105"
          sizes="(max-width:768px) 100vw, 33vw"
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/55 via-transparent to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-edge-accent shadow-sm">
          {course.domain ?? "Formation"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[#050505] group-hover:text-edge-accent">
          {course.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#050505]/55">
          {course.short_description ?? course.objectives?.[0]}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#050505]/50">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-edge-accent" />
            {course.duration ?? "—"}
          </span>
          <span>{course.level ?? "—"}</span>
          <span>{formatsLabel}</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-edge-accent/8 px-2.5 py-1 text-[11px] font-medium text-edge-accent">
            <Award className="h-3 w-3" />
            {course.badge_name ?? "Open Badge Byound"}
          </span>
        </div>

        {audience === "life" && isCpfEligible(course) ? (
          <p className="mt-3 text-xs font-medium text-edge-accent">Éligible CPF</p>
        ) : null}
        {audience === "life" && nextDatesLabel(course) ? (
          <p className="mt-3 text-xs text-[#050505]/45">{nextDatesLabel(course)}</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="text-sm font-semibold text-[#050505]">
            {audience === "life" ? formatPriceLabel(course) ?? "" : course.price_label}
          </p>
          <Link
            href={href}
            className="inline-flex items-center justify-center rounded-xl bg-edge-accent px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7B74FF]"
          >
            Découvrir la formation
          </Link>
        </div>
      </div>
    </article>
  );
}

export function EdgeBusinessFormerEquipesPage({
  initialCourses,
  audience = "business",
  initialQuery = "",
  initialFormat = "",
  initialTheme = "",
  initialFinancement = "",
}: Props) {
  const life = audience === "life";
  const { links } = useEdgePremiumConfig();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [chipId, setChipId] = useState("all");
  const [format, setFormat] = useState(initialFormat);

  useEffect(() => {
    if (!life) return;
    if (!initialQuery && !initialFormat && !initialTheme && !initialFinancement) return;
    void fetch("/api/catalog-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: initialQuery,
        format: initialFormat,
        theme: initialTheme,
        financement: initialFinancement,
      }),
    }).catch(() => undefined);
  }, [life, initialQuery, initialFormat, initialTheme, initialFinancement]);

  const visibleCourses = useMemo(() => {
    if (!life) return filterTrainingCourses(initialCourses, searchQuery, chipId);
    let list = filterParticulierCatalog(initialCourses, {
      q: searchQuery,
      format: format || undefined,
      theme: initialTheme || undefined,
      financement: initialFinancement || undefined,
    });
    if (format === "intensif") list = sortIntensifBySession(list);
    return list;
  }, [life, initialCourses, searchQuery, chipId, format, initialTheme, initialFinancement]);

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#050505]">
      <section className="relative overflow-hidden bg-[#050505] px-5 pb-12 pt-28 sm:px-8 sm:pt-32 lg:px-10">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,91,255,0.22),transparent_55%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-edge-accent-light">
            {life ? "Formations courtes" : "Former vos équipes"}
          </p>
          <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-white">
            {life
              ? "Développez une compétence concrète pour avancer dans votre parcours."
              : "Des formations concrètes pour développer les compétences de vos collaborateurs."}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/60">
            {life
              ? "Intelligence artificielle, prospection, négociation, prise de parole : chaque formation indique son programme, sa durée, son prix et ses prochaines dates."
              : "Intelligence artificielle appliquée, commerce, relation client et management. Session dédiée à votre entreprise, ou inscription de salariés aux sessions programmées."}
          </p>
        </div>
      </section>

      <section className="sticky top-0 z-30 border-b border-[#050505]/8 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8 lg:px-10">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#050505]/35" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une formation…"
              className="w-full rounded-2xl border border-[#050505]/10 bg-[#F7F7F5] py-3.5 pl-12 pr-4 text-base outline-none transition focus:border-edge-accent/40 focus:ring-2 focus:ring-edge-accent/10"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {SEARCH_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSearchQuery(s)}
                className="rounded-full border border-[#050505]/8 px-3 py-1 text-xs text-[#050505]/50 hover:border-edge-accent/25 hover:text-edge-accent"
              >
                {s}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {life ? (
              <>
                {[
                  { id: "", label: "Tous les formats" },
                  { id: "court", label: "2-3 h en ligne" },
                  { id: "intensif", label: "Intensif 5 jours" },
                ].map((chip) => (
                  <button
                    key={chip.id || "all"}
                    type="button"
                    onClick={() => setFormat(chip.id)}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
                      format === chip.id
                        ? "bg-edge-accent text-white shadow-sm"
                        : "border border-[#050505]/10 bg-[#F7F7F5] text-[#050505]/65 hover:border-edge-accent/25",
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </>
            ) : (
              FORMATION_FILTER_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setChipId(chip.id)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
                  chipId === chip.id
                    ? "bg-edge-accent text-white shadow-sm"
                    : "border border-[#050505]/10 bg-[#F7F7F5] text-[#050505]/65 hover:border-edge-accent/25",
                )}
              >
                {chip.label}
              </button>
            ))
            )}
          </div>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-7xl">
          {visibleCourses.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[#050505]/12 bg-white py-20 text-center">
              <p className="text-sm text-[#050505]/50">Aucune formation ne correspond à votre recherche.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setChipId("all");
                  setFormat("");
                }}
                className="mt-4 text-sm font-medium text-edge-accent hover:underline"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {visibleCourses.map((course) => (
                <FormationCard key={course.slug} course={course} audience={audience} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-[#050505]/8 bg-white px-5 py-14 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="text-lg font-semibold">
            {life ? "Besoin d'aide pour choisir ?" : "Besoin d'une session adaptée à votre entreprise ?"}
          </p>
          <p className="mt-2 text-sm text-[#050505]/55">
            {life
              ? "Chaque fiche détaille le programme. Les Open Badges attestent la compétence une fois la formation validée."
              : "Les tests et les Open Badges s'intègrent aux formations : ils situent le niveau de départ et attestent les compétences acquises."}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <EdgePremiumButton href={links.contact} shape="revolut">
              {life ? "Parler de mon projet" : "Parlons de vos besoins"}
            </EdgePremiumButton>
          </div>
        </div>
      </section>
    </div>
  );
}
