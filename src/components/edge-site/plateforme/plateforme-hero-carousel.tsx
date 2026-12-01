"use client";

import { HubHeroCarousel, type HubHeroCard } from "@/components/edge-site/hub/hub-hero-carousel";
import { PLATEFORME_SPACES } from "@/lib/plateforme/plateforme-hub";

export function PlateformeHeroCarousel({ pagePath }: { pagePath: string }) {
  const items: HubHeroCard[] = PLATEFORME_SPACES.map((space) => ({
    id: space.id,
    name: space.label,
    badge: space.badge,
    color: space.color,
    accroche: space.accroche,
    href: `${pagePath}#${space.id}`,
    gradient: space.gradient,
    posterUrl: null,
    videoUrl: null,
    playVideo: false,
    footnote: "Web et mobile",
    liveLabel: `${space.label}, ${space.badge}`,
  }));

  return (
    <HubHeroCarousel
      items={items}
      ariaLabel="Espaces de la plateforme Byound"
      ctaLabel="Découvrir l’espace →"
      prevLabel="Espace précédent"
      nextLabel="Espace suivant"
      autoMs={6500}
      initialIndex={0}
    />
  );
}
