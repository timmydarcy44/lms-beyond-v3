import { ApprenantOpenBadgesSection } from "@/components/apprenant/apprenant-open-badges-section";
import { ApprenantWalletBadgesGrid } from "@/components/apprenant/apprenant-wallet-badges-grid";
import { getApprenantDashboardData } from "@/lib/queries/apprenant";
import {
  APPRENANT_PAGE_KICKER,
  APPRENANT_PAGE_LEAD,
  APPRENANT_PAGE_SHELL,
  APPRENANT_PAGE_TITLE,
} from "@/lib/apprenant/connect-nav";

export const dynamic = "force-dynamic";

export default async function DashboardApprenantWalletPage() {
  const data = await getApprenantDashboardData();
  const earnedOpenBadges = data.earnedOpenBadges ?? [];
  const visibleOpenBadges = data.visibleOpenBadges ?? [];

  return (
    <div className={APPRENANT_PAGE_SHELL}>
      <section className="space-y-2">
        <p className={APPRENANT_PAGE_KICKER}>Wallet</p>
        <h1 className={APPRENANT_PAGE_TITLE}>Mes Open Badges obtenus</h1>
        <p className={APPRENANT_PAGE_LEAD}>
          Retrouvez ici vos badges Byound. Rendez un badge public quand vous voulez le montrer, choisissez les
          livrables visibles, puis partage-le sur LinkedIn.
        </p>
      </section>

      <ApprenantWalletBadgesGrid badges={earnedOpenBadges} />

      {visibleOpenBadges.length > 0 ? (
        <section className="space-y-4 pt-4">
          <div className="space-y-1">
            <p className={APPRENANT_PAGE_KICKER}>À obtenir</p>
            <h2 className="text-lg font-medium text-white">Badges disponibles</h2>
          </div>
          <ApprenantOpenBadgesSection badges={visibleOpenBadges} />
        </section>
      ) : null}
    </div>
  );
}
