"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { HubVerticalTabs } from "@/components/edge-site/hub/hub-vertical-tabs";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  SCHOOL_SPECIALTY_OPEN_BADGE,
  schoolUniverseTiles,
  type SchoolSpecialty,
  type SchoolUniverse,
} from "@/lib/ecole/school-specialties";

function specialitesLabel(count: number) {
  return `${count} spécialité${count > 1 ? "s" : ""}`;
}

function medalLabel(item: SchoolSpecialty) {
  return `Médaille de spécialité ${item.name}, ${item.levelLabel}`;
}

function MedalLink({
  item,
  href,
  size,
  className,
  style,
}: {
  item: SchoolSpecialty;
  href: string;
  size: number;
  className?: string;
  style?: CSSProperties;
}) {
  const imageUrl = SCHOOL_SPECIALTY_OPEN_BADGE[item.id];
  if (!imageUrl) return null;
  const tip = `${item.name} · ${item.levelLabel}`;
  return (
    <Link
      href={href}
      aria-label={medalLabel(item)}
      title={tip}
      className={`group block outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#070C1C] ${className ?? "relative"}`}
      style={style}
    >
      <span className="absolute inset-0 transition-transform duration-200 ease-out group-hover:-translate-y-[6px] group-focus-visible:-translate-y-[6px] group-hover:drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)] group-focus-visible:drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]">
        <Image
          src={imageUrl}
          alt={medalLabel(item)}
          fill
          sizes={`${size}px`}
          className="object-contain"
        />
      </span>
      <span className="pointer-events-none absolute left-1/2 top-[72%] z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#070C1C] opacity-0 shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        {tip}
      </span>
    </Link>
  );
}

function UniverseMedalsDesktop({
  specialties,
  routes,
}: {
  specialties: SchoolSpecialty[];
  routes: EdgeMarketingRoutes;
}) {
  const size = 200;
  const step = Math.round(size * 0.85);
  const n = specialties.length;
  const width = size + Math.max(0, n - 1) * step;
  const middle = (n - 1) / 2;
  return (
    <div className="relative flex min-h-0 w-full flex-1 items-end justify-center pb-3">
      <div
        className="relative w-full max-w-full"
        style={{ containerType: "inline-size", maxWidth: width, aspectRatio: `${width} / ${size}` }}
      >
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width,
            height: size,
            marginLeft: -width / 2,
            marginTop: -size / 2,
            transform: `scale(min(1, 100cqw / ${width}))`,
          }}
        >
          {specialties.map((item, index) => {
            const tilt = n <= 1 ? 0 : ((index - middle) / Math.max(middle, 1)) * 6;
            return (
              <span
                key={item.id}
                className="absolute top-0"
                style={{
                  width: size,
                  height: size,
                  left: index * step,
                  transform: `rotate(${tilt}deg)`,
                  zIndex: 1,
                }}
              >
                <MedalLink item={item} href={routes[item.hrefKey]} size={size} className="absolute inset-0" />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function UniverseMedalsMobile({
  specialties,
  routes,
}: {
  specialties: SchoolSpecialty[];
  routes: EdgeMarketingRoutes;
}) {
  const size = 140;
  return (
    <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
      {specialties.map((item) => (
        <MedalLink
          key={item.id}
          item={item}
          href={routes[item.hrefKey]}
          size={size}
          className="relative h-[140px] w-[140px] shrink-0 snap-center"
        />
      ))}
    </div>
  );
}

function UniversePanelCopy({
  tile,
  routes,
  compact,
}: {
  tile: ReturnType<typeof schoolUniverseTiles>[number];
  routes: EdgeMarketingRoutes;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "px-0 pb-1 pt-4" : "pb-6 pt-2"}>
      <p className="text-sm font-medium" style={{ color: tile.color }}>
        {tile.question}
      </p>
      <p className={`mt-1 font-semibold tracking-tight text-white ${compact ? "text-xl" : "text-[1.65rem]"}`}>
        Les spécialités de l’univers {tile.label}
      </p>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">{tile.description}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tile.specialties.map((item) => (
            <Link
              key={item.id}
              href={routes[item.hrefKey]}
              className="rounded-full border bg-white/5 px-3 py-1.5 text-[13px] font-medium text-white"
              style={{ borderColor: item.color, color: item.color }}
            >
              {item.name} · {item.levelLabel}
            </Link>
          ))}
        </div>
        <Link
          href={`${routes.ecole}?univers=${tile.id}#specialites`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-white"
        >
          Voir les {specialitesLabel(tile.count)} →
        </Link>
      </div>
    </div>
  );
}

function UniversePanel({
  tile,
  routes,
  compact,
}: {
  tile: ReturnType<typeof schoolUniverseTiles>[number];
  routes: EdgeMarketingRoutes;
  compact?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-[#070C1C] ${compact ? "rounded-[22px]" : "h-full"}`}>
      <div
        className="pointer-events-none absolute inset-0 motion-safe:transition-opacity motion-safe:duration-[250ms]"
        style={{
          background: `radial-gradient(ellipse 72% 58% at 50% 32%, ${tile.color}4D 0%, transparent 68%)`,
        }}
        aria-hidden
      />
      <div className={`relative flex h-full flex-col ${compact ? "px-4 py-5" : "px-7 pt-5"}`}>
        {compact ? (
          <UniverseMedalsMobile specialties={tile.specialties} routes={routes} />
        ) : (
          <UniverseMedalsDesktop specialties={tile.specialties} routes={routes} />
        )}
        <UniversePanelCopy tile={tile} routes={routes} compact={compact} />
      </div>
    </div>
  );
}

export function EcoleUniverseBento({
  routes,
  specialties,
  activeUniverse,
}: {
  routes: EdgeMarketingRoutes;
  specialties: SchoolSpecialty[];
  activeUniverse?: SchoolUniverse | null;
}) {
  const tiles = schoolUniverseTiles(specialties);
  const items = tiles.map((tile) => ({
    ...tile,
    countLabel: `${tile.count} →`,
  }));

  return (
    <HubVerticalTabs
      items={items}
      ariaLabel="Univers Byound School"
      defaultId={activeUniverse}
      renderPanel={(tile, compact) => <UniversePanel tile={tile} routes={routes} compact={compact} />}
    />
  );
}
