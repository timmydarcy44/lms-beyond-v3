"use client";

import { HubHeroCarousel, type HubHeroCard } from "@/components/edge-site/hub/hub-hero-carousel";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { schoolHeroSpecialties, type SchoolSpecialty } from "@/lib/ecole/school-specialties";

function toCard(item: SchoolSpecialty, routes: EdgeMarketingRoutes): HubHeroCard {
  return {
    id: item.id,
    name: item.name,
    badge: item.badge,
    color: item.color,
    accroche: item.accroche,
    href: routes[item.hrefKey],
    gradient: item.gradient,
    posterUrl: item.posterUrl,
    videoUrl: item.videoUrl,
    playVideo: Boolean(item.droitImageOk && item.videoUrl),
    liveLabel: `${item.name}, ${item.levelLabel} ${item.titleCode}`,
  };
}

function trackCursusClick(item: HubHeroCard, position: number) {
  const payload = { event: "ecole_voir_cursus", cursus: item.id, position };
  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(payload);
  void fetch("/api/page-views", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      path: `/ecole?event=voir_cursus&cursus=${encodeURIComponent(item.id)}&position=${position}`,
      referrer: document.referrer,
    }),
  }).catch(() => undefined);
}

export function EcoleHeroCarousel({
  routes,
  specialties,
  initialIndex = 1,
}: {
  routes: EdgeMarketingRoutes;
  specialties?: SchoolSpecialty[];
  initialIndex?: number;
}) {
  const items = schoolHeroSpecialties(specialties).map((item) => toCard(item, routes));
  return (
    <HubHeroCarousel
      items={items}
      ariaLabel="Spécialités Byound School"
      ctaLabel="Voir le cursus →"
      prevLabel="Spécialité précédente"
      nextLabel="Spécialité suivante"
      autoMs={6500}
      initialIndex={initialIndex}
      onCtaClick={trackCursusClick}
    />
  );
}
