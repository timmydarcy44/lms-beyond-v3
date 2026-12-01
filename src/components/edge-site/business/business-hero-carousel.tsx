"use client";

import { HubHeroCarousel, type HubHeroCard } from "@/components/edge-site/hub/hub-hero-carousel";
import type { BusinessHeroFormation } from "@/lib/business/business-hero-formations";

function toCard(item: BusinessHeroFormation): HubHeroCard {
  return {
    id: item.id,
    name: item.title,
    badge: item.badge,
    color: item.color,
    accroche: item.accroche,
    href: item.href,
    gradient: item.gradient,
    posterUrl: item.posterUrl,
    videoUrl: item.videoUrl,
    playVideo: Boolean(item.videoUrl),
    footnote: item.footnote,
    liveLabel: item.liveLabel,
  };
}

export function BusinessHeroCarousel({ items }: { items: BusinessHeroFormation[] }) {
  return (
    <HubHeroCarousel
      items={items.map(toCard)}
      ariaLabel="Formations Byound Business"
      ctaLabel="Voir la formation →"
      prevLabel="Formation précédente"
      nextLabel="Formation suivante"
      autoMs={6000}
      initialIndex={0}
    />
  );
}
