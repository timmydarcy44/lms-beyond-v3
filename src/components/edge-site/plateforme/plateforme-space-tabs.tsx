"use client";

import Link from "next/link";

import { HubVerticalTabs } from "@/components/edge-site/hub/hub-vertical-tabs";
import { PlateformeSpacePreview } from "@/components/edge-site/plateforme/plateforme-space-previews";
import { PLATEFORME_SPACES, type PlateformeSpace } from "@/lib/plateforme/plateforme-hub";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

function CopyBlock({
  space,
  href,
  compact,
}: {
  space: PlateformeSpace;
  href: string;
  compact?: boolean;
}) {
  return (
    <>
      <p className="text-sm font-medium" style={{ color: space.color }}>
        {space.audience}
      </p>
      <p className={`mt-1 font-semibold tracking-tight text-white ${compact ? "text-xl" : "text-[1.65rem]"}`}>
        {space.title}
      </p>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">{space.body}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {space.chips.map((chip) => (
            <span
              key={chip}
              className="rounded-full border bg-white/5 px-3 py-1.5 text-[13px] font-medium"
              style={{ borderColor: space.color, color: space.color }}
            >
              {chip}
            </span>
          ))}
        </div>
        <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-white">
          {space.moreLabel}
        </Link>
      </div>
    </>
  );
}

function SpacePanel({
  space,
  href,
  compact,
}: {
  space: PlateformeSpace;
  href: string;
  compact?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-[#070C1C] ${compact ? "rounded-[22px]" : "h-full"}`}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 72% 58% at 50% 18%, ${space.color}4D 0%, transparent 68%)` }}
        aria-hidden
      />
      <div className={`relative flex h-full flex-col ${compact ? "px-4 py-5" : "px-7 pt-5"}`}>
        <div className="min-h-0 flex-1">
          <PlateformeSpacePreview id={space.id} />
        </div>
        <div className={compact ? "pt-4" : "pb-6 pt-4"}>
          <CopyBlock space={space} href={href} compact={compact} />
        </div>
      </div>
    </div>
  );
}

export function PlateformeSpaceTabs({ routes }: { routes: EdgeMarketingRoutes }) {
  return (
    <HubVerticalTabs
      items={PLATEFORME_SPACES}
      ariaLabel="Espaces de la plateforme Byound"
      defaultId="rh"
      renderPanel={(space, compact) => (
        <SpacePanel
          space={space}
          href={space.hrefKey ? routes[space.hrefKey] : `#${space.id}`}
          compact={compact}
        />
      )}
    />
  );
}
