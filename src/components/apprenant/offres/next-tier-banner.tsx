import Link from "next/link";
import { MatchRing } from "@/components/apprenant/offres/match-ring";
import { proveSkillHref, type NextTierDto } from "@/lib/offres/offer-match-display";

export function NextTierBanner({ tier }: { tier: NextTierDto | null }) {
  if (!tier) return null;
  const first = tier.skills[0];
  return (
    <div className="flex flex-col gap-3 rounded-[18px] border border-[#3A2F8A] bg-[linear-gradient(90deg,#1A1460_0%,#4A2AD4_100%)] px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
      <MatchRing percent={tier.match} size={56} />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold leading-snug text-[#F2F4FA]">
          Prouve {tier.count} compétence{tier.count > 1 ? "s" : ""} de plus pour dépasser {tier.palier} %{" "}
          sur votre meilleur match
        </p>
        <p className="mt-0.5 truncate text-[12px] text-[#C9C2FF]">
          {tier.title}
          {tier.city ? ` · ${tier.city}` : ""}
          {tier.skills.length ? ` · ${tier.skills.join(" et ")}` : ""}
        </p>
      </div>
      <Link
        href={proveSkillHref(first)}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-[#1A1460] transition hover:bg-[#F2F4FA]"
      >
        Prouver une compétence →
      </Link>
    </div>
  );
}
