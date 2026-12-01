"use client";

import { HubHeroCarousel, type HubHeroCard } from "@/components/edge-site/hub/hub-hero-carousel";
import type { ParticuliersHeroFormation } from "@/lib/particuliers/particuliers-hero-formations";

function toCard(item: ParticuliersHeroFormation): HubHeroCard {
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

export function ParticuliersHeroCarousel({ items }: { items: ParticuliersHeroFormation[] }) {
  if (!items.length) return null;
  return (
    <HubHeroCarousel
      items={items.map(toCard)}
      ariaLabel="Formations Byound pour particuliers"
      ctaLabel="Voir la formation →"
      prevLabel="Formation précédente"
      nextLabel="Formation suivante"
      autoMs={6200}
      initialIndex={0}
    />
  );
}
