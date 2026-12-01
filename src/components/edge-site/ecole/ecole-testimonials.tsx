"use client";

import Image from "next/image";
import { useState } from "react";

import type { SchoolTestimonial } from "@/lib/ecole/school-specialties";

export function EcoleTestimonials({ items }: { items: SchoolTestimonial[] }) {
  const [index, setIndex] = useState(0);
  const active = items[index];
  if (!active) return null;

  return (
    <section className="bg-[#070C1C] px-5 py-20 text-[#F2F4FA] sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-[#0E1430]">
          {active.videoUrl ? (
            <video
              className="h-full w-full object-cover"
              src={active.videoUrl}
              poster={active.posterUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
            >
              {active.captionsUrl ? (
                <track kind="subtitles" srcLang="fr" src={active.captionsUrl} label="Français" default />
              ) : null}
            </video>
          ) : active.posterUrl ? (
            <Image src={active.posterUrl} alt="" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[#9AA3BD]">Témoignage</div>
          )}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9AA3BD]">Ils en parlent</p>
          <blockquote className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            « {active.quote} »
          </blockquote>
          <p className="mt-6 text-sm text-[#9AA3BD]">
            {active.firstName}
            {active.roleLabel ? ` · ${active.roleLabel}` : ""}
            {active.company ? ` · ${active.company}` : ""}
          </p>
          {items.length > 1 ? (
            <div className="mt-8 flex flex-wrap gap-2">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`min-h-11 rounded-full px-4 text-sm ${
                    i === index ? "bg-white text-[#0B0F1E]" : "border border-[#1C2443] text-white/80"
                  }`}
                >
                  {item.firstName}
                </button>
              ))}
            </div>
          ) : null}
          <p className="mt-6 text-sm text-[#9AA3BD]">
            {items.length} témoignage{items.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>
    </section>
  );
}
