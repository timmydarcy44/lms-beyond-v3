"use client";

import Link from "next/link";

import { BusinessNeedPreview } from "@/components/edge-site/business/business-need-previews";
import { HubVerticalTabs } from "@/components/edge-site/hub/hub-vertical-tabs";
import { BUSINESS_NEEDS, type BusinessNeed } from "@/lib/business/business-hub";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

const VIDEO_NEEDS = new Set(["comprendre", "cartographier"]);

function CopyBlock({
  need,
  href,
  compact,
}: {
  need: BusinessNeed;
  href: string;
  compact?: boolean;
}) {
  return (
    <>
      <p className="text-sm font-medium" style={{ color: need.color }}>
        {need.kicker}
      </p>
      <p className={`mt-1 font-semibold tracking-tight text-white ${compact ? "text-xl" : "text-[1.65rem]"}`}>
        {need.title}
      </p>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">{need.body}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {need.chips.map((chip) => (
            <span
              key={chip}
              className="rounded-full border bg-white/5 px-3 py-1.5 text-[13px] font-medium"
              style={{ borderColor: need.color, color: need.color }}
            >
              {chip}
            </span>
          ))}
        </div>
        <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-white">
          {need.moreLabel}
        </Link>
      </div>
    </>
  );
}

function NeedPanel({
  need,
  href,
  compact,
  active,
}: {
  need: BusinessNeed;
  href: string;
  compact?: boolean;
  active?: boolean;
}) {
  const isVideo = VIDEO_NEEDS.has(need.id);

  if (isVideo) {
    return (
      <div
        className={`group relative overflow-hidden bg-[#070C1C] ${compact ? "min-h-[240px] rounded-[22px]" : "h-full"}`}
      >
        <div className={compact ? "aspect-video" : "absolute inset-0"}>
          <BusinessNeedPreview id={need.id} active={active} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-[#070C1C] via-[#070C1C]/85 to-transparent px-5 pb-5 pt-16 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 lg:block">
          <CopyBlock need={need} href={href} compact />
        </div>
        {compact ? (
          <div className="px-4 py-3">
            <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-white">
              {need.moreLabel}
            </Link>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#070C1C] ${compact ? "rounded-[22px]" : "h-full"}`}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 72% 58% at 50% 18%, ${need.color}4D 0%, transparent 68%)` }}
        aria-hidden
      />
      <div className={`relative flex h-full flex-col ${compact ? "px-4 py-5" : "px-7 pt-5"}`}>
        <div className="min-h-0 flex-1">
          <BusinessNeedPreview id={need.id} />
        </div>
        <div className={compact ? "pt-4" : "pb-6 pt-4"}>
          <CopyBlock need={need} href={href} compact={compact} />
        </div>
      </div>
    </div>
  );
}

export function BusinessNeedTabs({ routes }: { routes: EdgeMarketingRoutes }) {
  return (
    <HubVerticalTabs
      items={BUSINESS_NEEDS}
      ariaLabel="Processus Byound Business"
      renderPanel={(need, compact, selected) => (
        <NeedPanel need={need} href={routes[need.hrefKey]} compact={compact} active={selected} />
      )}
    />
  );
}
