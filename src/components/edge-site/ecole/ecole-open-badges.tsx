import { HubOpenBadges } from "@/components/edge-site/hub/hub-open-badges";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export function EcoleOpenBadges({ routes }: { routes: EdgeMarketingRoutes }) {
  return (
    <HubOpenBadges
      content={{
        kicker: "Les Open Badges",
        title: "Votre diplôme dit ce que vous avez appris. Vos badges prouvent ce que vous savez faire.",
        steps: [
          {
            title: "Vous pratiquez en entreprise",
            body: "Un vrai poste, des missions, un tuteur. La compétence se construit sur le terrain.",
          },
          {
            title: "Vous prouvez",
            body: "Vous déposez une preuve de ce que vous avez réellement fait, pas un QCM isolé.",
          },
          {
            title: "Vous recevez votre badge",
            body: "Le badge est délivré quand les critères publics sont atteints. Niveau et date sont visibles.",
          },
          {
            title: "Le recruteur vérifie",
            body: "Un lien public. Un clic. Le badge est authentique, ou il ne l’est pas.",
          },
        ],
        footer:
          "Standard international ouvert, reconnu par les plateformes de recrutement. Les badges s’ajoutent à votre titre RNCP, ils ne le remplacent pas.",
        moreHref: routes.businessOpenBadges,
        moreLabel: "",
        pill: "✓ Vérifiable en 1 clic",
        cardKicker: "Open Badge · niveau confirmé",
        cardTitle: "Prospection à froid",
        cardSubtitle: "Léa M. · exemple · 12 juin 2026",
        fields: [
          { label: "Délivré par", value: "Byound School" },
          { label: "Validé par", value: "Critères publics" },
          { label: "Critères", value: "Preuve d’activité en entreprise" },
          { label: "Preuve", value: "Mission réalisée" },
          { label: "Statut", value: "✓ Authentique, vérifié", accent: true },
        ],
        cardNote: "Carte d’exemple. Aucun titulaire réel n’est affiché ici.",
        primaryHref: routes.businessOpenBadges,
        primaryLabel: "Ajouter à LinkedIn",
        secondaryHref: routes.businessOpenBadges,
        secondaryLabel: "Vérifier",
      }}
    />
  );
}
