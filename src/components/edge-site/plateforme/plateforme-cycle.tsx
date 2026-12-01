import Link from "next/link";

import { PLATEFORME_CYCLE } from "@/lib/plateforme/plateforme-hub";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export function PlateformeCycle({ routes }: { routes: EdgeMarketingRoutes }) {
  return (
    <div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PLATEFORME_CYCLE.map((step, index) => (
          <div key={step.n} className="relative">
            {index < PLATEFORME_CYCLE.length - 1 ? (
              <span
                className="pointer-events-none absolute right-[-10px] top-10 z-10 hidden text-[#C9C2FF] xl:block"
                aria-hidden
              >
                →
              </span>
            ) : null}
            <Link
              href={routes[step.hrefKey]}
              className="block h-full rounded-[28px] border border-[#E4E5EC] bg-[#F7F7FA] p-6 transition hover:border-[#6E5BFF]/40"
            >
              <p className="text-sm font-semibold text-[#6E5BFF]">{step.n}</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C6378]">{step.body}</p>
            </Link>
          </div>
        ))}
      </div>
      <p className="mt-6 rounded-[22px] border border-[#E4E5EC] bg-[#EEF3FF] px-5 py-4 text-sm text-[#3A3480]">
        ↻ Les résultats du pilotage relancent l’évaluation : le cycle recommence, équipe après équipe.
      </p>
    </div>
  );
}
