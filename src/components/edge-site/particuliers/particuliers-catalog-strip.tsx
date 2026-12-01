"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

import {
  buildCatalogHref,
  catalogThemes,
  formatHeroBadge,
  formatPriceLabel,
  hasOpenBadge,
  inferParticulierFormat,
  isCpfEligible,
  nextSessionDate,
} from "@/lib/particuliers/catalog-format";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";
import { courseDetailHref } from "@/lib/particuliers/catalog-format";

function trackSearch(params: { q?: string; format?: string; theme?: string; financement?: string }) {
  void fetch("/api/catalog-search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  }).catch(() => undefined);
}

export function ParticuliersCatalogStrip({
  catalogHref,
  count,
  featured,
  themes,
  courses,
}: {
  catalogHref: string;
  count: number;
  featured: TrainingCoursePublic[];
  themes: string[];
  courses: TrainingCoursePublic[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState("");
  const [financement, setFinancement] = useState("");
  const hasCpf = useMemo(() => courses.some(isCpfEligible), [courses]);
  const themeList = themes.length ? themes : catalogThemes(courses);

  const go = (params: { q?: string; format?: string; theme?: string; financement?: string }) => {
    trackSearch(params);
    router.push(buildCatalogHref(catalogHref, params));
  };

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    go({ q, theme: theme || undefined, financement: financement || undefined });
  };

  return (
    <section className="bg-[#F7F6F2] px-5 py-20 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">Le catalogue</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight text-[#0B0F1E] sm:text-5xl">
              Trouvez votre formation
            </h2>
          </div>
          <Link
            href={catalogHref}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-[#0B0F1E]"
          >
            Voir tout le catalogue · {count} formation{count > 1 ? "s" : ""} →
          </Link>
        </div>

        <form onSubmit={onSearch} className="mt-8 flex flex-col gap-3">
          <input
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Rechercher : no-code, prospection, IA…"
            className="w-full rounded-2xl border border-[#0B0F1E]/10 bg-white px-5 py-3.5 text-base outline-none focus:border-[#6E5BFF]/40 focus:ring-2 focus:ring-[#6E5BFF]/10"
          />
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => go({})}
              className="shrink-0 rounded-full bg-[#0B0F1E] px-4 py-2 text-sm font-medium text-white"
            >
              Tous les formats
            </button>
            <button
              type="button"
              onClick={() => go({ format: "court" })}
              className="shrink-0 rounded-full border border-[#0B0F1E]/10 bg-white px-4 py-2 text-sm font-medium"
            >
              2-3 h en ligne
            </button>
            <button
              type="button"
              onClick={() => go({ format: "intensif" })}
              className="shrink-0 rounded-full border border-[#0B0F1E]/10 bg-white px-4 py-2 text-sm font-medium"
            >
              Intensif 5 jours
            </button>
            <label className="shrink-0">
              <span className="sr-only">Thème</span>
              <select
                value={theme}
                onChange={(event) => {
                  const value = event.target.value;
                  setTheme(value);
                  go({ theme: value || undefined, q: q || undefined, financement: financement || undefined });
                }}
                className="rounded-full border border-[#0B0F1E]/10 bg-white px-4 py-2 text-sm font-medium"
              >
                <option value="">Thème</option>
                {themeList.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="shrink-0">
              <span className="sr-only">Financement</span>
              <select
                value={financement}
                onChange={(event) => {
                  const value = event.target.value;
                  setFinancement(value);
                  go({ financement: value || undefined, q: q || undefined, theme: theme || undefined });
                }}
                className="rounded-full border border-[#0B0F1E]/10 bg-white px-4 py-2 text-sm font-medium"
              >
                <option value="">Financement</option>
                {hasCpf ? <option value="cpf">Éligible CPF</option> : null}
                <option value="personnel">Financement personnel</option>
              </select>
            </label>
          </div>
        </form>

        {featured.length ? (
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {featured.map((course) => {
              const format = inferParticulierFormat(course);
              const intensive = format === "intensif";
              const session = nextSessionDate(course);
              const price = formatPriceLabel(course);
              const practical = intensive
                ? session
                  ? `Prochaine session : ${session} · finançable selon situation`
                  : "Finançable selon situation"
                : "Accès immédiat · à votre rythme";
              return (
                <article
                  key={course.id}
                  className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#0B0F1E]/8 bg-white"
                >
                  <div className="relative h-28 bg-gradient-to-br from-[#1A1038] to-[#071428]">
                    {course.cover_url ? (
                      <Image src={course.cover_url} alt="" fill className="object-cover opacity-70" sizes="320px" />
                    ) : null}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                          intensive ? "bg-[#1E8E4E] text-white" : "bg-[#2D7BE0] text-white"
                        }`}
                      >
                        {formatHeroBadge(course)}
                      </span>
                      {hasOpenBadge(course) ? (
                        <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#0B0F1E]">
                          ✦ Badge
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    {course.domain ? (
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C6378]">
                        {course.domain}
                      </p>
                    ) : null}
                    <h3 className="mt-2 text-lg font-semibold leading-snug">{course.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#5C6378]">{practical}</p>
                    {price ? <p className="mt-3 text-sm font-semibold">{price}</p> : null}
                    <Link
                      href={courseDetailHref(course)}
                      className="mt-auto inline-flex min-h-11 items-center pt-4 text-sm font-semibold"
                    >
                      Voir →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}

        {themeList.length ? (
          <div className="mt-8 flex flex-wrap gap-2">
            {themeList.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => go({ theme: item })}
                className="rounded-full border border-[#0B0F1E]/10 bg-white px-3 py-1.5 text-sm"
              >
                {item}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
